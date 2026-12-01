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
  async analyzeMealPhoto(imageBase64: string, mimeType: string, note?: string): Promise<MealAnalysisResponse> {
    const res = await fetch('/api/analyze-meal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType, note: note?.trim() || undefined }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Could not analyze food photo.');
    }
    return data as MealAnalysisResponse;
  }

  async analyzeNutritionLabel(imageBase64: string, mimeType: string): Promise<LabelAnalysisResult> {
    const res = await fetch('/api/analyze-label', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Could not read nutrition label.');
    }
    return data as LabelAnalysisResult;
  }

  async lookupBarcode(code: string): Promise<BarcodeProduct> {
    const clean = encodeURIComponent(code.trim());
    const res = await fetch(`/api/barcode/${clean}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Barcode lookup failed.');
    }
    return data as BarcodeProduct;
  }

  async generateDailyReview(payload: {
    userName: string;
    date: string;
    totals: NutrientVector;
    targets: NutrientVector;
    meals: MealEntry[];
    signatureHash: string;
  }): Promise<DailyInsightResult> {
    const res = await fetch('/api/daily-insights', {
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
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Could not generate AI daily review.');
    }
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
   * plus a lightweight thumbnail for localStorage meal history.
   */
  async compressImage(source: File | Blob | string, maxDim = 1280, quality = 0.82): Promise<{ dataUrl: string; thumbnail: string; mimeType: string }> {
    const imgSrc =
      typeof source === 'string'
        ? source
        : await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Failed to read image file.'));
            reader.readAsDataURL(source);
          });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image.'));
      el.src = imgSrc;
    });

    const renderToDataUrl = (limit: number, q: number): string => {
      const scale = Math.min(1, limit / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return imgSrc;
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', q);
    };

    return {
      dataUrl: renderToDataUrl(maxDim, quality),
      thumbnail: renderToDataUrl(220, 0.65),
      mimeType: 'image/jpeg',
    };
  }
}
