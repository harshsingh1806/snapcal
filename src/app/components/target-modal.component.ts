import { Component, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import {
  ALL_NUTRIENTS,
  NUTRIENT_META,
  NutrientKey,
  NutrientVector,
  PRIMARY_NUTRIENTS,
  SECONDARY_NUTRIENTS,
  TARGET_PRESETS,
  TargetPreset,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-target-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      (click)="close.emit()"
    >
      <div
        class="w-full sm:max-w-xl bg-white/55 dark:bg-[#0A0E0C]/60 backdrop-blur-md border border-[#141C18]/18 dark:border-white/18 rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden"
        (click)="$event.stopPropagation()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="target-modal-title"
      >
        <div class="flex items-center justify-between px-6 py-4 border-b border-[#E2E8E4] dark:border-[#27312C]">
          <div>
            <h2 id="target-modal-title" class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">
              Customize Daily Targets
            </h2>
            <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-0.5">
              Changes apply immediately across your daily dashboard and insights.
            </p>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#526059] dark:text-[#9AA8A1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622]"
            aria-label="Close"
          >
            <app-icon name="x" [size]="18"></app-icon>
          </button>
        </div>

        <div class="overflow-y-auto px-6 py-5 space-y-6">
          <!-- Presets -->
          <div class="space-y-2">
            <p class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">Quick Presets</p>
            <div class="flex flex-wrap gap-2">
              @for (preset of presets; track preset.id) {
                <button
                  type="button"
                  (click)="applyPreset(preset)"
                  class="px-3 py-2 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] hover:border-[#346250] dark:hover:border-[#67A88C] hover:bg-[#EBF3EF] dark:hover:bg-[#1C2E26] transition-colors whitespace-nowrap"
                >
                  {{ preset.name }}
                </button>
              }
            </div>
          </div>

          <!-- Primary 4 Targets -->
          <div class="space-y-3">
            <h3 class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
              Primary Dashboard Targets
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              @for (key of primaryKeys; track key) {
                <label class="block space-y-1">
                  <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
                    {{ meta[key].label }} ({{ meta[key].unit }})
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    [ngModel]="draft()[key]"
                    (ngModelChange)="updateField(key, $event)"
                    class="w-full h-11 px-3.5 rounded-xl bg-white/18 dark:bg-black/20 border border-[#E2E8E4] dark:border-[#27312C] font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                  />
                </label>
              }
            </div>
          </div>

          <!-- Secondary 6 Targets -->
          <div class="space-y-3 pt-4 border-t border-[#E2E8E4] dark:border-[#27312C]">
            <h3 class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
              Expanded Nutrient Benchmarks
            </h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              @for (key of secondaryKeys; track key) {
                <label class="block space-y-1">
                  <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
                    {{ meta[key].label }} ({{ meta[key].unit }})
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    [ngModel]="draft()[key]"
                    (ngModelChange)="updateField(key, $event)"
                    class="w-full h-11 px-3 rounded-xl bg-white/18 dark:bg-black/20 border border-[#E2E8E4] dark:border-[#27312C] font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                  />
                </label>
              }
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#141C18]/10 dark:border-white/10 bg-white/15 dark:bg-black/20">
          <button
            type="button"
            (click)="close.emit()"
            class="h-11 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            (click)="save()"
            class="h-11 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold whitespace-nowrap"
          >
            Save Targets
          </button>
        </div>
      </div>
    </div>
  `,
})
export class TargetModalComponent implements OnInit {
  readonly store = inject(StoreService);
  @Output() close = new EventEmitter<void>();

  readonly meta = NUTRIENT_META;
  readonly primaryKeys = PRIMARY_NUTRIENTS;
  readonly secondaryKeys = SECONDARY_NUTRIENTS;
  readonly presets = TARGET_PRESETS;
  readonly draft = signal<NutrientVector>({ ...TARGET_PRESETS[0].targets });

  ngOnInit(): void {
    this.draft.set({ ...this.store.targets() });
  }

  applyPreset(preset: TargetPreset): void {
    this.draft.set({ ...preset.targets });
  }

  updateField(key: NutrientKey, value: string | number): void {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    this.draft.update((d) => ({ ...d, [key]: parsed }));
  }

  save(): void {
    const cleaned = { ...this.draft() };
    for (const key of ALL_NUTRIENTS) {
      if (!Number.isFinite(cleaned[key]) || cleaned[key] <= 0) {
        cleaned[key] = TARGET_PRESETS[0].targets[key];
      }
    }
    this.store.updateTargets(cleaned);
    this.close.emit();
  }
}
