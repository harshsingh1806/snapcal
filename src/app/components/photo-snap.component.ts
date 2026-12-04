import {
  Component,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api.service';
import { StoreService } from '../services/store.service';
import { findBestDatabaseMatch } from '../data/indian-foods.data';
import {
  MealEntry,
  MealItem,
  MealType,
  NUTRIENT_META,
  NutrientVector,
  RecognizedPhotoFood,
  SECONDARY_NUTRIENTS,
  emptyNutrients,
  generateId,
  guessCurrentMealType,
  normalizeMealType,
  scaleNutrients,
  sumNutrients,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-photo-snap',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 class="font-display text-2xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
            Snap Food Photo
          </h2>
          <p class="text-sm text-[#526059] dark:text-[#9AA8A1] mt-1">
            Built for dal, roti, sabzi &amp; homemade meals without barcodes—photograph your plate and only enter each food's weight.
          </p>
        </div>
        @if (stage() !== 'capture') {
          <button
            type="button"
            (click)="resetFlow()"
            class="self-start sm:self-auto min-h-[40px] px-3.5 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <app-icon name="refresh" [size]="14"></app-icon>
            <span>New Photo</span>
          </button>
        }
      </div>

      <!-- Error Banner -->
      @if (errorMsg()) {
        <div class="p-4 rounded-2xl border border-[#C43E3E]/40 bg-[#C43E3E]/5 dark:bg-[#C43E3E]/10 flex items-start gap-3">
          <app-icon name="alert" [size]="18" customClass="text-[#C43E3E] dark:text-[#F07878] shrink-0 mt-0.5"></app-icon>
          <div class="flex-1 text-sm">
            <p class="font-medium text-[#141C18] dark:text-[#EFF3F1]">{{ errorMsg() }}</p>
            <div class="mt-2 flex flex-wrap gap-2">
              @if (previewDataUrl()) {
                <button
                  type="button"
                  (click)="analyzeCurrentPhoto()"
                  class="px-3 py-1.5 rounded-lg bg-[#346250] dark:bg-[#67A88C] text-white dark:text-[#0E1512] text-xs font-medium"
                >
                  Retry Analysis
                </button>
              }
              <button
                type="button"
                (click)="switchToManual.emit()"
                class="px-3 py-1.5 rounded-lg border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
              >
                Use Offline Manual Search
              </button>
            </div>
          </div>
        </div>
      }

      <!-- STAGE 1: CAPTURE OR UPLOAD -->
      @if (stage() === 'capture') {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div class="lg:col-span-7 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5">
            @if (cameraActive()) {
              <div class="space-y-4">
                <div class="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
                  <video
                    #videoEl
                    autoplay
                    playsinline
                    muted
                    class="w-full h-full object-cover"
                  ></video>
                </div>
                <div class="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    (click)="captureFromCamera()"
                    class="h-12 px-6 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <app-icon name="camera" [size]="18"></app-icon>
                    <span>Capture Plate</span>
                  </button>
                  <button
                    type="button"
                    (click)="stopCamera()"
                    class="h-12 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#526059] dark:text-[#9AA8A1] whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            } @else if (previewDataUrl()) {
              <div class="space-y-4">
                <div class="relative rounded-xl overflow-hidden bg-[#F1F5F2] dark:bg-[#101412] aspect-[4/3]">
                  <img
                    [src]="previewDataUrl()"
                    alt="Selected meal photo"
                    class="w-full h-full object-cover"
                  />
                </div>

                <div class="space-y-1.5">
                  <label for="meal-photo-note" class="block text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
                    Optional note (helps refine ingredients like ghee or oil)
                  </label>
                  <input
                    id="meal-photo-note"
                    type="text"
                    [ngModel]="userNote()"
                    (ngModelChange)="userNote.set($event)"
                    placeholder="e.g., homemade moong dal, light ghee on roti"
                    class="w-full h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] text-sm text-[#141C18] dark:text-[#EFF3F1] placeholder:text-[#8A9890] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                  />
                </div>

                <div class="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    (click)="analyzeCurrentPhoto()"
                    class="flex-1 min-w-[200px] h-12 px-6 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <app-icon name="sparkles" [size]="17"></app-icon>
                    <span>Identify Foods in Photo</span>
                  </button>
                  <button
                    type="button"
                    (click)="clearPreview()"
                    class="h-12 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#526059] dark:text-[#9AA8A1] whitespace-nowrap"
                  >
                    Retake
                  </button>
                </div>
              </div>
            } @else {
              <!-- Dropzone / Capture Actions -->
              <div
                class="rounded-2xl border border-dashed border-[#141C18]/20 dark:border-white/20 bg-transparent p-8 sm:p-10 text-center space-y-5"
                (dragover)="$event.preventDefault()"
                (drop)="onDrop($event)"
              >
                <div class="w-12 h-12 mx-auto rounded-2xl bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#346250] dark:text-[#67A88C] flex items-center justify-center">
                  <app-icon name="camera" [size]="24"></app-icon>
                </div>
                <div class="space-y-1.5 max-w-sm mx-auto">
                  <h3 class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    Take or upload a photo of your food
                  </h3>
                  <p class="text-sm text-[#526059] dark:text-[#9AA8A1]">
                    Works with thalis, bowls of dal, rotis, sabzi, idli, dosa, fruit, or any unbarcoded dish.
                  </p>
                </div>

                <div class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    (click)="startCamera()"
                    class="w-full sm:w-auto h-12 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <app-icon name="camera" [size]="17"></app-icon>
                    <span>Open Camera</span>
                  </button>

                  <label class="w-full sm:w-auto h-12 px-5 rounded-xl border border-[#141C18]/15 dark:border-white/15 bg-white/20 dark:bg-black/20 backdrop-blur-xs text-sm font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/65 dark:hover:bg-black/50 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                    <app-icon name="upload" [size]="17"></app-icon>
                    <span>{{ preparingPhoto() ? 'Preparing Photo...' : 'Upload Photo' }}</span>
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      [disabled]="preparingPhoto()"
                      (change)="onFileSelected($event)"
                    />
                  </label>
                </div>
              </div>
            }
          </div>

          <!-- Right Step Guide -->
          <div class="lg:col-span-5 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div class="space-y-4">
              <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                How Photo-to-Weight Works
              </h3>
              <ol class="space-y-4 text-sm text-[#526059] dark:text-[#9AA8A1]">
                <li class="flex gap-3">
                  <span class="font-mono tabular-nums text-xs font-semibold text-[#346250] dark:text-[#67A88C] pt-0.5">01</span>
                  <div>
                    <p class="font-medium text-[#141C18] dark:text-[#EFF3F1]">Snap your plate or bowl</p>
                    <p class="text-xs mt-0.5">Gemini Vision recognizes every dish—like yellow dal tadka, phulka roti, or bhindi sabzi.</p>
                  </div>
                </li>
                <li class="flex gap-3">
                  <span class="font-mono tabular-nums text-xs font-semibold text-[#346250] dark:text-[#67A88C] pt-0.5">02</span>
                  <div>
                    <p class="font-medium text-[#141C18] dark:text-[#EFF3F1]">Enter only the weight</p>
                    <p class="text-xs mt-0.5">Type the weight from your scale in grams (or tap a 1-click shortcut like 1 katori or 2 rotis).</p>
                  </div>
                </li>
                <li class="flex gap-3">
                  <span class="font-mono tabular-nums text-xs font-semibold text-[#346250] dark:text-[#67A88C] pt-0.5">03</span>
                  <div>
                    <p class="font-medium text-[#141C18] dark:text-[#EFF3F1]">Instant 10-nutrient breakdown</p>
                    <p class="text-xs mt-0.5">Calories, protein, iron, calcium, fiber, potassium, and more scale live per gram before saving.</p>
                  </div>
                </li>
              </ol>
            </div>

            <div class="pt-4 border-t border-[#E2E8E4] dark:border-[#27312C] text-xs text-[#526059] dark:text-[#9AA8A1]">
              Recognized Indian staples are automatically cross-matched with SnapCal's offline ICMR-NIN database for consistent nutrition math.
            </div>
          </div>
        </div>
      }

      <!-- STAGE 2: ANALYZING SKELETON -->
      @if (stage() === 'analyzing') {
        <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-6 sm:p-8 space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center gap-4">
              @if (thumbnailDataUrl()) {
                <img [src]="thumbnailDataUrl()" alt="Analyzing meal" class="w-16 h-16 rounded-xl object-cover shrink-0" />
              }
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    Identifying foods in your photo...
                  </h3>
                  <span class="font-mono tabular-nums text-xs px-2 py-0.5 rounded-lg bg-[#346250]/12 dark:bg-[#67A88C]/18 text-[#346250] dark:text-[#67A88C]">
                    {{ analyzingSeconds() }}s
                  </span>
                </div>
                <p class="text-sm text-[#526059] dark:text-[#9AA8A1] mt-0.5">
                  @if (analyzingSeconds() < 10) {
                    Detecting dishes and per-100g nutrition profiles so you only have to confirm the weight.
                  } @else if (analyzingSeconds() < 22) {
                    Still classifying your plate (retrying with fast backup model if busy)...
                  } @else {
                    Taking longer than usual due to model load. It will time out automatically shortly, or you can cancel and retry.
                  }
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="cancelAnalysis()"
              class="self-start sm:self-center h-10 px-4 rounded-xl border border-[#141C18]/20 dark:border-white/20 bg-white/15 dark:bg-black/20 text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/40 dark:hover:bg-black/40 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
          <div class="space-y-3">
            <div class="h-20 rounded-xl bg-[#F1F5F2]/60 dark:bg-[#1E2622]/60 animate-pulse"></div>
            <div class="h-20 rounded-xl bg-[#F1F5F2]/60 dark:bg-[#1E2622]/60 animate-pulse"></div>
            <div class="h-14 rounded-xl bg-[#F1F5F2]/60 dark:bg-[#1E2622]/60 animate-pulse w-2/3"></div>
          </div>
        </div>
      }

      <!-- STAGE 3: WEIGHT-ONLY CONFIRMATION FLOW -->
      @if (stage() === 'confirm-weight') {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Left: Detected Dishes Asking ONLY for Weight -->
          <div class="lg:col-span-8 space-y-4">
            <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8E4] dark:border-[#27312C]">
                <div class="flex items-center gap-3.5 min-w-0">
                  @if (thumbnailDataUrl()) {
                    <img
                      [src]="thumbnailDataUrl()"
                      alt="Captured meal"
                      class="w-14 h-14 rounded-xl object-cover border border-[#E2E8E4] dark:border-[#27312C] shrink-0"
                    />
                  }
                  <div class="min-w-0">
                    <p class="text-xs font-medium text-[#346250] dark:text-[#67A88C]">
                      Step 2 · Confirm Weight Only
                    </p>
                    <input
                      type="text"
                      [ngModel]="mealTitle()"
                      (ngModelChange)="mealTitle.set($event)"
                      class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1] bg-transparent border-b border-transparent hover:border-[#E2E8E4] dark:hover:border-[#27312C] focus:border-[#346250] dark:focus:border-[#67A88C] focus:outline-none w-full truncate"
                      aria-label="Meal title"
                    />
                  </div>
                </div>

                <!-- Meal Slot Segmented Control -->
                <div class="flex items-center gap-1 p-1 rounded-xl bg-white/10 dark:bg-black/15 shrink-0">
                  @for (slot of mealSlots; track slot) {
                    <button
                      type="button"
                      (click)="mealType.set(slot)"
                      class="px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap"
                      [class]="
                        mealType() === slot
                          ? 'bg-white/75 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1] shadow-xs'
                          : 'text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                      "
                    >
                      {{ slot }}
                    </button>
                  }
                </div>
              </div>

              @if (recognizedItems().length === 0) {
                <div class="py-8 text-center space-y-3">
                  <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]">
                    No food items remain on this plate.
                  </p>
                  <button
                    type="button"
                    (click)="resetFlow()"
                    class="px-4 h-10 rounded-xl bg-[#346250] dark:bg-[#67A88C] text-white dark:text-[#0E1512] text-xs font-semibold"
                  >
                    Try Another Photo
                  </button>
                </div>
              } @else {
                <div class="divide-y divide-[#E2E8E4] dark:divide-[#27312C]">
                  @for (item of recognizedItems(); track item.id) {
                    <div class="py-5 first:pt-1 last:pb-1 space-y-3.5">
                      <!-- Item Title + Live Scaled Primary Stats -->
                      <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-2">
                            <input
                              type="text"
                              [ngModel]="item.name"
                              (ngModelChange)="updateItemName(item.id, $event)"
                              class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1] bg-transparent border-b border-transparent hover:border-[#E2E8E4] focus:border-[#346250] focus:outline-none w-full"
                              aria-label="Food item name"
                            />
                          </div>
                          <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-0.5">
                            {{ item.matchSource === 'database' ? 'Matched with offline Indian DB' : 'Per-100g by Gemini Vision' }}
                            @if (item.note) {
                              <span aria-hidden="true"> · </span>{{ item.note }}
                            }
                          </p>
                        </div>

                        <button
                          type="button"
                          (click)="removeItem(item.id)"
                          class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#526059] dark:text-[#9AA8A1] hover:text-[#C43E3E] dark:hover:text-[#F07878] hover:bg-[#F7F9F8] dark:hover:bg-[#1E2622]"
                          aria-label="Remove item"
                        >
                          <app-icon name="trash" [size]="16"></app-icon>
                        </button>
                      </div>

                      <!-- FOCUSED WEIGHT-ONLY INPUT ROW -->
                      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/12 dark:bg-black/15 border border-[#141C18]/10 dark:border-white/10 rounded-xl p-3.5">
                        <div class="flex items-center gap-2">
                          <app-icon name="scale" [size]="16" customClass="text-[#346250] dark:text-[#67A88C] shrink-0"></app-icon>
                          <span class="text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1] whitespace-nowrap">
                            Enter weight
                          </span>
                          <span class="text-[11px] text-[#526059] dark:text-[#9AA8A1] font-mono tabular-nums whitespace-nowrap">
                            (est. ~{{ item.estimatedGrams }}g)
                          </span>
                        </div>

                        <div class="flex items-center gap-2">
                          <button
                            type="button"
                            (click)="nudgeWeight(item.id, -25)"
                            class="h-11 px-2.5 rounded-lg border border-[#141C18]/12 dark:border-white/14 bg-white/20 dark:bg-black/20 text-xs font-mono font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/70 dark:hover:bg-black/50 whitespace-nowrap"
                          >
                            -25g
                          </button>

                          <div class="relative flex items-center">
                            <input
                              type="number"
                              min="1"
                              max="3000"
                              step="any"
                              [ngModel]="displayWeightValue(item)"
                              (ngModelChange)="onWeightInput(item.id, $event)"
                              class="w-24 h-11 pl-3 pr-8 rounded-lg bg-white/25 dark:bg-black/25 border-2 border-[#346250] dark:border-[#67A88C] font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1] focus:outline-none"
                              [attr.aria-label]="'Weight for ' + item.name"
                            />
                            <span class="absolute right-2.5 text-xs font-mono text-[#526059] dark:text-[#9AA8A1] pointer-events-none">
                              {{ item.weightUnit }}
                            </span>
                          </div>

                          <button
                            type="button"
                            (click)="nudgeWeight(item.id, 25)"
                            class="h-11 px-2.5 rounded-lg border border-[#141C18]/12 dark:border-white/14 bg-white/20 dark:bg-black/20 text-xs font-mono font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/70 dark:hover:bg-black/50 whitespace-nowrap"
                          >
                            +25g
                          </button>

                          <button
                            type="button"
                            (click)="toggleItemUnit(item.id)"
                            class="h-11 px-2.5 rounded-lg border border-[#E2E8E4] dark:border-[#27312C] text-xs font-mono text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] whitespace-nowrap"
                            title="Switch between grams and ounces"
                          >
                            {{ item.weightUnit === 'g' ? 'oz' : 'g' }}
                          </button>
                        </div>
                      </div>

                      <!-- Dish-Specific Quick Weight Shortcuts -->
                      @if (item.quickWeights.length > 0) {
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="text-[11px] text-[#526059] dark:text-[#9AA8A1] mr-1">No scale?</span>
                          @for (preset of item.quickWeights; track preset.label) {
                            <button
                              type="button"
                              (click)="setExactGrams(item.id, preset.grams)"
                              class="px-2.5 py-1.5 rounded-lg text-xs border transition-colors whitespace-nowrap"
                              [class]="
                                Math.abs(item.weightGrams - preset.grams) < 1
                                  ? 'border-[#346250] dark:border-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#141C18] dark:text-[#EFF3F1] font-medium'
                                  : 'border-[#E2E8E4] dark:border-[#27312C] text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                              "
                            >
                              {{ preset.label }} · <span class="font-mono tabular-nums">{{ preset.grams }}g</span>
                            </button>
                          }
                        </div>
                      }

                      <!-- Live Calculated Nutrient Strip -->
                      <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#141C18] dark:text-[#EFF3F1]">
                          <span class="font-semibold">{{ scaledFor(item).calories }} kcal</span>
                          <span class="text-[#526059] dark:text-[#9AA8A1]">·</span>
                          <span>P {{ scaledFor(item).protein }}g</span>
                          <span class="text-[#526059] dark:text-[#9AA8A1]">·</span>
                          <span>Fe {{ scaledFor(item).iron }}mg</span>
                          <span class="text-[#526059] dark:text-[#9AA8A1]">·</span>
                          <span>Ca {{ scaledFor(item).calcium }}mg</span>
                        </div>
                        <button
                          type="button"
                          (click)="toggleItemDetails(item.id)"
                          class="font-sans text-[11px] font-medium text-[#346250] dark:text-[#67A88C] hover:underline whitespace-nowrap"
                        >
                          {{ item.expanded ? 'Hide macros & micros' : 'All 10 nutrients' }}
                        </button>
                      </div>

                      @if (item.expanded) {
                        <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 text-[11px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                          <div>Carbs <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledFor(item).carbs }}g</strong></div>
                          <div>Fat <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledFor(item).fat }}g</strong></div>
                          <div>Fiber <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledFor(item).fiber }}g</strong></div>
                          <div>Vit C <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledFor(item).vitaminC }}mg</strong></div>
                          <div>K <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledFor(item).potassium }}mg</strong></div>
                          <div>Na <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledFor(item).sodium }}mg</strong></div>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Right: Live Meal Total & Save Action -->
          <div class="lg:col-span-4 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5 lg:sticky lg:top-20">
            <div>
              <p class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">Live Meal Total</p>
              <p class="font-mono tabular-nums text-3xl font-bold text-[#141C18] dark:text-[#EFF3F1] mt-1">
                {{ draftTotals().calories }} <span class="text-sm font-normal text-[#526059] dark:text-[#9AA8A1]">kcal</span>
              </p>
              <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-1 font-mono tabular-nums">
                {{ recognizedItems().length }} {{ recognizedItems().length === 1 ? 'item' : 'items' }} · {{ totalGrams() }} g total weight
              </p>
            </div>

            <div class="grid grid-cols-3 gap-3 py-4 border-y border-[#E2E8E4] dark:border-[#27312C]">
              <div>
                <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Protein</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] mt-0.5">
                  {{ draftTotals().protein }} g
                </p>
              </div>
              <div>
                <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Iron</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] mt-0.5">
                  {{ draftTotals().iron }} mg
                </p>
              </div>
              <div>
                <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Calcium</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] mt-0.5">
                  {{ draftTotals().calcium }} mg
                </p>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-y-2 gap-x-4 text-xs font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
              @for (key of secondaryKeys; track key) {
                <div class="flex items-center justify-between">
                  <span class="font-sans">{{ meta[key].label }}</span>
                  <span class="text-[#141C18] dark:text-[#EFF3F1]">{{ draftTotals()[key] }}{{ meta[key].unit }}</span>
                </div>
              }
            </div>

            <button
              type="button"
              [disabled]="recognizedItems().length === 0"
              (click)="saveMeal()"
              class="w-full h-12 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] disabled:opacity-50 dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <app-icon name="check" [size]="17"></app-icon>
              <span>Save Meal to {{ store.selectedDate() }}</span>
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class PhotoSnapComponent implements OnDestroy {
  readonly api = inject(ApiService);
  readonly store = inject(StoreService);

  @Output() mealSaved = new EventEmitter<void>();
  @Output() switchToManual = new EventEmitter<void>();
  @ViewChild('videoEl') videoEl?: ElementRef<HTMLVideoElement>;

  readonly Math = Math;
  readonly meta = NUTRIENT_META;
  readonly secondaryKeys = SECONDARY_NUTRIENTS;
  readonly mealSlots: MealType[] = ['morning', 'afternoon', 'evening', 'night'];

  readonly stage = signal<'capture' | 'analyzing' | 'confirm-weight'>('capture');
  readonly cameraActive = signal(false);
  readonly preparingPhoto = signal(false);
  readonly analyzingSeconds = signal(0);
  readonly previewDataUrl = signal<string | null>(null);
  readonly thumbnailDataUrl = signal<string | null>(null);
  readonly mimeType = signal('image/jpeg');
  readonly userNote = signal('');
  readonly errorMsg = signal('');

  readonly mealTitle = signal('Home-Cooked Meal');
  readonly mealType = signal<MealType>(this.store.preferredLogSlot());
  readonly recognizedItems = signal<RecognizedPhotoFood[]>([]);

  private mediaStream: MediaStream | null = null;
  private analyzeAbort: AbortController | null = null;
  private analyzeTimer: ReturnType<typeof setInterval> | null = null;
  private activeRequestId = 0;

  readonly draftTotals = computed<NutrientVector>(() => {
    const list = this.recognizedItems();
    if (list.length === 0) return emptyNutrients();
    return sumNutrients(list.map((i) => scaleNutrients(i.per100g, i.weightGrams)));
  });

  readonly totalGrams = computed(() =>
    Math.round(this.recognizedItems().reduce((sum, i) => sum + Math.max(0, i.weightGrams), 0))
  );

  ngOnDestroy(): void {
    this.abortActiveAnalysis();
    this.stopCamera();
  }

  async startCamera(): Promise<void> {
    this.errorMsg.set('');
    if (!navigator.mediaDevices?.getUserMedia) {
      this.errorMsg.set('Camera access is not supported in this browser. Please upload a photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      this.mediaStream = stream;
      this.cameraActive.set(true);
      setTimeout(() => {
        if (this.videoEl?.nativeElement) {
          this.videoEl.nativeElement.srcObject = stream;
        }
      }, 30);
    } catch {
      this.errorMsg.set('Could not open camera permission. You can upload a food photo from your device instead.');
    }
  }

  stopCamera(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    this.cameraActive.set(false);
  }

  async captureFromCamera(): Promise<void> {
    const video = this.videoEl?.nativeElement;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const raw = canvas.toDataURL('image/jpeg', 0.9);
    this.stopCamera();
    await this.prepareImage(raw);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    await this.prepareImage(file);
    input.value = '';
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await this.prepareImage(file);
    }
  }

  private async prepareImage(source: File | string): Promise<void> {
    this.errorMsg.set('');
    this.preparingPhoto.set(true);
    try {
      const compressed = await this.api.compressImage(source);
      this.previewDataUrl.set(compressed.dataUrl);
      this.thumbnailDataUrl.set(compressed.thumbnail);
      this.mimeType.set(compressed.mimeType);
    } catch (err) {
      this.errorMsg.set(err instanceof Error ? err.message : 'Failed to process selected image.');
    } finally {
      this.preparingPhoto.set(false);
    }
  }

  private stopAnalyzeTimer(): void {
    if (this.analyzeTimer !== null) {
      clearInterval(this.analyzeTimer);
      this.analyzeTimer = null;
    }
    this.analyzingSeconds.set(0);
  }

  private abortActiveAnalysis(): void {
    this.activeRequestId += 1;
    if (this.analyzeAbort) {
      this.analyzeAbort.abort();
      this.analyzeAbort = null;
    }
    this.stopAnalyzeTimer();
  }

  cancelAnalysis(): void {
    this.abortActiveAnalysis();
    this.stage.set('capture');
    this.errorMsg.set('');
  }

  clearPreview(): void {
    this.abortActiveAnalysis();
    this.previewDataUrl.set(null);
    this.thumbnailDataUrl.set(null);
    this.errorMsg.set('');
  }

  resetFlow(): void {
    this.abortActiveAnalysis();
    this.stopCamera();
    this.stage.set('capture');
    this.previewDataUrl.set(null);
    this.thumbnailDataUrl.set(null);
    this.recognizedItems.set([]);
    this.userNote.set('');
    this.errorMsg.set('');
  }

  async analyzeCurrentPhoto(): Promise<void> {
    const dataUrl = this.previewDataUrl();
    if (!dataUrl || this.stage() === 'analyzing') return;

    this.abortActiveAnalysis();
    const reqId = ++this.activeRequestId;
    const controller = new AbortController();
    this.analyzeAbort = controller;

    this.errorMsg.set('');
    this.analyzingSeconds.set(0);
    this.stage.set('analyzing');

    this.analyzeTimer = setInterval(() => {
      this.analyzingSeconds.update((s) => s + 1);
    }, 1000);

    try {
      const result = await this.api.analyzeMealPhoto(
        dataUrl,
        this.mimeType(),
        this.userNote(),
        controller.signal
      );

      if (reqId !== this.activeRequestId) return;

      if (!result.items || result.items.length === 0) {
        this.stage.set('capture');
        this.errorMsg.set(
          result.mealTitle || 'No recognizable food was found in this image. Try a clearer top-down photo.'
        );
        return;
      }

      const validSlot = result.mealTypeGuess
        ? normalizeMealType(result.mealTypeGuess)
        : this.store.preferredLogSlot();
      this.mealType.set(validSlot);
      this.mealTitle.set(result.mealTitle || 'Snapped Meal');

      const allFoods = this.store.allFoods();
      const mapped: RecognizedPhotoFood[] = result.items.map((item) => {
        const dbMatch = findBestDatabaseMatch(item.name, item.hindiAlias, allFoods);
        const estGrams = Math.max(10, Math.round(item.estimatedGrams || 100));

        const quickWeights =
          Array.isArray(item.quickWeights) && item.quickWeights.length > 0
            ? item.quickWeights
                .filter((q) => q && q.label && Number(q.grams) > 0)
                .slice(0, 4)
                .map((q) => ({ label: q.label, grams: Math.round(q.grams) }))
            : [
                { label: '100g', grams: 100 },
                { label: '1 katori', grams: 150 },
              ];

        return {
          id: generateId('rf'),
          name: item.name,
          hindiAlias: item.hindiAlias,
          category: item.category,
          matchedFoodId: dbMatch?.id,
          matchSource: dbMatch ? 'database' : 'gemini',
          per100g: dbMatch ? { ...dbMatch.per100g } : { ...item.per100g },
          weightGrams: estGrams,
          weightUnit: 'g',
          estimatedGrams: estGrams,
          quickWeights,
          note: item.note,
          expanded: false,
        };
      });

      this.recognizedItems.set(mapped);
      this.stage.set('confirm-weight');
    } catch (err) {
      if (reqId !== this.activeRequestId) return;
      this.stage.set('capture');
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      this.errorMsg.set(
        err instanceof Error ? err.message : 'Unable to analyze meal photo right now.'
      );
    } finally {
      if (reqId === this.activeRequestId) {
        this.analyzeAbort = null;
        this.stopAnalyzeTimer();
      }
    }
  }

  displayWeightValue(item: RecognizedPhotoFood): number {
    if (item.weightUnit === 'oz') {
      return Math.round((item.weightGrams / 28.3495) * 10) / 10;
    }
    return Math.round(item.weightGrams * 10) / 10;
  }

  onWeightInput(id: string, raw: string | number): void {
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 0) return;
    this.recognizedItems.update((list) =>
      list.map((item) => {
        if (item.id !== id) return item;
        const grams = item.weightUnit === 'oz' ? val * 28.3495 : val;
        return { ...item, weightGrams: Math.max(1, Math.round(grams * 10) / 10) };
      })
    );
  }

  setExactGrams(id: string, grams: number): void {
    this.recognizedItems.update((list) =>
      list.map((item) => (item.id === id ? { ...item, weightGrams: Math.max(1, grams) } : item))
    );
  }

  nudgeWeight(id: string, deltaGrams: number): void {
    this.recognizedItems.update((list) =>
      list.map((item) =>
        item.id === id
          ? { ...item, weightGrams: Math.max(5, Math.round(item.weightGrams + deltaGrams)) }
          : item
      )
    );
  }

  toggleItemUnit(id: string): void {
    this.recognizedItems.update((list) =>
      list.map((item) =>
        item.id === id ? { ...item, weightUnit: item.weightUnit === 'g' ? 'oz' : 'g' } : item
      )
    );
  }

  updateItemName(id: string, name: string): void {
    this.recognizedItems.update((list) =>
      list.map((item) => (item.id === id ? { ...item, name } : item))
    );
  }

  toggleItemDetails(id: string): void {
    this.recognizedItems.update((list) =>
      list.map((item) => (item.id === id ? { ...item, expanded: !item.expanded } : item))
    );
  }

  removeItem(id: string): void {
    this.recognizedItems.update((list) => list.filter((i) => i.id !== id));
  }

  scaledFor(item: RecognizedPhotoFood): NutrientVector {
    return scaleNutrients(item.per100g, item.weightGrams);
  }

  saveMeal(): void {
    const drafts = this.recognizedItems();
    if (drafts.length === 0) return;

    const mealItems: MealItem[] = drafts.map((d) => {
      const grams = Math.max(1, Math.round(d.weightGrams * 10) / 10);
      return {
        id: generateId('mi'),
        foodId: d.matchedFoodId,
        name: d.name.trim() || 'Recognized Food',
        quantity: d.weightUnit === 'oz' ? Math.round((grams / 28.3495) * 10) / 10 : grams,
        unit: d.weightUnit,
        grams,
        per100g: { ...d.per100g },
        nutrients: scaleNutrients(d.per100g, grams),
        source: 'photo',
      };
    });

    const entry: MealEntry = {
      id: generateId('meal'),
      date: this.store.selectedDate(),
      mealType: this.mealType(),
      title: this.mealTitle().trim() || mealItems.map((i) => i.name).slice(0, 2).join(' & '),
      createdAt: new Date().toISOString(),
      items: mealItems,
      totals: sumNutrients(mealItems.map((i) => i.nutrients)),
      photoThumbnail: this.thumbnailDataUrl() || undefined,
      notes: this.userNote().trim() || undefined,
    };

    this.store.addMeal(entry);
    this.resetFlow();
    this.mealSaved.emit();
  }
}
