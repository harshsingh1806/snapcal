import { Injectable } from '@angular/core';
import {
  BarcodeProduct,
  DailyInsightResult,
  LabelAnalysisResult,
  MealEntry,
  MealType,
  NutrientVector,
  QuickWeightPreset,
} from '../models/nutrition.models';

export interface MealAnalysisResponse {
  mealTitle: string;
  mealTypeGuess: MealType;
  items: Array<{
    name: string;
    hindiAlias?: string;
    category?: string;
    estimatedGrams: number;
    quickWeights: QuickWeightPreset[];
    per100g: NutrientVector;
    note?: string;
  }>;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private async fetchJsonWithTimeout<T>(
    url: string,
    init: RequestInit,
    timeoutMs: number,
    fallbackError: string,
    externalSignal?: AbortSignal
  ): Promise<T> {
    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => {
      controller.abort(externalSignal?.reason ?? new Error('Cancelled'));
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        const cancelErr = new Error('Analysis cancelled.');
        cancelErr.name = 'AbortError';
        throw cancelErr;
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('Request timed out'));
    }, timeoutMs);

    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      const rawText = await res.text();
      let data: Record<string, unknown> | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          data = null;
        }
      }

      if (!res.ok) {
        const serverMsg =
          (data && typeof data['error'] === 'string' && data['error']) ||
          (res.status === 413
            ? 'That photo is too large to upload. Try a smaller image.'
            : res.status === 503 || res.status === 504
              ? 'Food recognition is temporarily busy or timed out. Please tap Retry in a moment.'
              : fallbackError);
        throw new Error(serverMsg);
      }

      if (!data) {
        throw new Error(fallbackError);
      }

      return data as T;
    } catch (err) {
      if (timedOut) {
        throw new Error('Photo classification timed out. Please tap Retry or use Offline Manual Search.');
      }
      if (externalSignal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
        const cancelErr = new Error('Analysis cancelled.');
        cancelErr.name = 'AbortError';
        throw cancelErr;
      }
      if (err instanceof Error) {
        throw err;
      }
      throw new Error(fallbackError);
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  async analyzeMealPhoto(
    imageBase64: string,
    mimeType: string,
    note?: string,
    signal?: AbortSignal
  ): Promise<MealAnalysisResponse> {
    return this.fetchJsonWithTimeout<MealAnalysisResponse>(
      '/api/analyze-meal',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType, note: note?.trim() || undefined }),
      },
      45_000,
      'Could not analyze food photo.',
      signal
    );
  }

  async analyzeNutritionLabel(
    imageBase64: string,
    mimeType: string,
    signal?: AbortSignal
  ): Promise<LabelAnalysisResult> {
    return this.fetchJsonWithTimeout<LabelAnalysisResult>(
      '/api/analyze-label',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType }),
      },
      40_000,
      'Could not read nutrition label.',
      signal
    );
  }

  async lookupBarcode(code: string): Promise<BarcodeProduct> {
    const clean = encodeURIComponent(code.trim());
    return this.fetchJsonWithTimeout<BarcodeProduct>(
      `/api/barcode/${clean}`,
      { method: 'GET' },
      15_000,
      'Barcode lookup failed.'
    );
  }

  async generateDailyReview(payload: {
    userName: string;
    date: string;
    totals: NutrientVector;
    targets: NutrientVector;
    meals: MealEntry[];
    signatureHash: string;
  }): Promise<DailyInsightResult> {
    const data = await this.fetchJsonWithTimeout<{
      summary?: string;
      highlights?: string[];
      tips?: Array<{ title: string; body: string; nutrientFocus: string }>;
    }>(
      '/api/daily-insights',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: payload.userName,
          date: payload.date,
          totals: payload.totals,
          targets: payload.targets,
          meals: payload.meals.map((m) => ({
            mealType: m.mealType,
            title: m.title,
            calories: m.totals.calories,
            items: m.items.map((i) => `${i.name} (${i.grams}g)`),
          })),
        }),
      },
      35_000,
      'Could not generate AI daily review.'
    );

    return {
      signatureHash: payload.signatureHash,
      generatedAt: new Date().toISOString(),
      summary: data.summary || '',
      highlights: Array.isArray(data.highlights) ? data.highlights : [],
      tips: Array.isArray(data.tips) ? data.tips : [],
    };
  }

  /**
   * Resizes an image file or data URL into a crisp JPEG for fast Gemini Vision upload
   * plus a lightweight thumbnail for meal history, with a strict decode timeout.
   */
  async compressImage(
    source: File | Blob | string,
    maxDim = 1024,
    quality = 0.78
  ): Promise<{ dataUrl: string; thumbnail: string; mimeType: string }> {
    let objectUrl: string | null = null;

    try {
      let imgSrc: string;
      if (typeof source === 'string') {
        imgSrc = source;
      } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        objectUrl = URL.createObjectURL(source);
        imgSrc = objectUrl;
      } else {
        imgSrc = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read image file.'));
          reader.readAsDataURL(source);
        });
      }

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        const timer = setTimeout(() => {
          el.onload = null;
          el.onerror = null;
          reject(new Error('Image decoding timed out. Please try a JPG or PNG photo.'));
        }, 12_000);

        el.onload = () => {
          clearTimeout(timer);
          if (!el.naturalWidth || !el.naturalHeight) {
            reject(new Error('Selected image appears empty or unsupported. Please try a JPG or PNG photo.'));
            return;
          }
          resolve(el);
        };
        el.onerror = () => {
          clearTimeout(timer);
          reject(new Error('Could not decode this image format. Please use a JPG, PNG, or WebP photo.'));
        };
        el.src = imgSrc;
      });

      const renderToDataUrl = (limit: number, q: number): string => {
        const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Could not prepare image canvas in this browser.');
        }
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/jpeg', q);
      };

      return {
        dataUrl: renderToDataUrl(maxDim, quality),
        thumbnail: renderToDataUrl(220, 0.62),
        mimeType: 'image/jpeg',
      };
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    }
  }
}
