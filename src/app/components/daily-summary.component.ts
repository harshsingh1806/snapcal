import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService } from '../services/store.service';
import {
  NUTRIENT_META,
  NutrientKey,
  PRIMARY_NUTRIENTS,
  SECONDARY_NUTRIENTS,
  formatDateLabel,
  getShortDayChip,
  getTodayDateStr,
  shiftDateStr,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-daily-summary',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <section
      aria-label="Daily Nutrition Summary"
      class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6"
    >
      <!-- Top Row: Date Switcher & Target Customizer -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-[#E2E8E4] dark:border-[#27312C]">
        <div class="flex items-center justify-between md:justify-start gap-2">
          <button
            type="button"
            (click)="store.shiftDate(-1)"
            class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] hover:bg-[#F7F9F8] dark:hover:bg-[#1E2622] transition-colors"
            aria-label="Previous day"
          >
            <app-icon name="chevron-left" [size]="18"></app-icon>
          </button>

          <div class="relative flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-[#F7F9F8] dark:hover:bg-[#1E2622] transition-colors">
            <app-icon name="calendar" [size]="16" customClass="text-[#346250] dark:text-[#67A88C] shrink-0"></app-icon>
            <div class="text-left">
              <p class="font-display text-sm sm:text-base font-semibold text-[#141C18] dark:text-[#EFF3F1] leading-tight whitespace-nowrap">
                {{ dateHeading() }}
              </p>
              <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
                {{ store.selectedDate() }}
              </p>
            </div>
            <input
              type="date"
              [value]="store.selectedDate()"
              (change)="onDatePick($event)"
              class="absolute inset-0 opacity-0 cursor-pointer"
              aria-label="Choose date"
            />
          </div>

          <button
            type="button"
            (click)="store.shiftDate(1)"
            class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] hover:bg-[#F7F9F8] dark:hover:bg-[#1E2622] transition-colors"
            aria-label="Next day"
          >
            <app-icon name="chevron-right" [size]="18"></app-icon>
          </button>

          @if (!isToday()) {
            <button
              type="button"
              (click)="store.jumpToToday()"
              class="ml-1 px-3 h-10 rounded-xl text-xs font-medium text-[#346250] dark:text-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/15 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Today
            </button>
          }
        </div>

        <!-- 7-Day Interactive Strip + Edit Targets -->
        <div class="flex items-center justify-between md:justify-end gap-3">
          <div class="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Recent days">
            @for (d of weekStrip(); track d.date) {
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="d.date === store.selectedDate()"
                (click)="store.setDate(d.date)"
                class="flex flex-col items-center justify-center min-w-[40px] h-11 px-2 rounded-xl text-xs transition-colors shrink-0"
                [class]="
                  d.date === store.selectedDate()
                    ? 'bg-[#346250] dark:bg-[#67A88C] text-white dark:text-[#0E1512] font-semibold'
                    : 'text-[#526059] dark:text-[#9AA8A1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622]'
                "
              >
                <span class="text-[10px] leading-none opacity-80">{{ d.weekday }}</span>
                <span class="font-mono tabular-nums text-xs leading-tight mt-0.5">{{ d.dayNum }}</span>
              </button>
            }
          </div>

          <button
            type="button"
            (click)="editTargets.emit()"
            class="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F7F9F8] dark:hover:bg-[#1E2622] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <app-icon name="sliders" [size]="14"></app-icon>
            <span>Edit Targets</span>
          </button>
        </div>
      </div>

      <!-- Primary 4 Targets Grid: Calories, Protein, Iron, Calcium -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-5">
        @for (key of primaryKeys; track key) {
          <div class="space-y-2.5">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                {{ meta[key].label }}
              </span>
              <span class="text-xs font-medium" [class]="statusTextClass(key)">
                {{ statusText(key) }}
              </span>
            </div>

            <div class="flex items-baseline gap-1.5">
              <span class="font-mono tabular-nums text-2xl font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                {{ formatVal(key, store.selectedDateTotals()[key]) }}
              </span>
              <span class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1]">
                / {{ formatVal(key, store.targets()[key]) }} {{ meta[key].unit }}
              </span>
            </div>

            <div
              class="h-2 w-full rounded-full bg-[#141C18]/12 dark:bg-white/14 overflow-hidden"
              role="progressbar"
              [attr.aria-label]="meta[key].label + ' progress'"
              [attr.aria-valuenow]="percent(key)"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                class="h-full rounded-full transition-all duration-300"
                [class]="barFillClass(key)"
                [style.width.%]="clampedPercent(key)"
              ></div>
            </div>

            <div class="flex items-center justify-between text-[11px] text-[#526059] dark:text-[#9AA8A1] font-mono tabular-nums">
              <span>{{ percent(key) }}%</span>
              <span>{{ remainingLabel(key) }}</span>
            </div>
          </div>
        }
      </div>

      <!-- Expandable Secondary Nutrients Toggle & Drawer -->
      <div class="mt-5 pt-4 border-t border-[#E2E8E4] dark:border-[#27312C]">
        <button
          type="button"
          (click)="expanded.set(!expanded())"
          class="w-full min-h-[40px] flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] transition-colors"
          [attr.aria-expanded]="expanded()"
        >
          <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="text-[#141C18] dark:text-[#EFF3F1] font-medium">
              {{ expanded() ? 'Hide' : 'More' }} nutrients
            </span>
            <span aria-hidden="true">·</span>
            <span class="font-mono tabular-nums">
              Carbs {{ formatVal('carbs', store.selectedDateTotals().carbs) }}g
            </span>
            <span aria-hidden="true">·</span>
            <span class="font-mono tabular-nums">
              Fat {{ formatVal('fat', store.selectedDateTotals().fat) }}g
            </span>
            <span aria-hidden="true">·</span>
            <span class="font-mono tabular-nums">
              Fiber {{ formatVal('fiber', store.selectedDateTotals().fiber) }}g
            </span>
            <span class="hidden sm:inline" aria-hidden="true">·</span>
            <span class="hidden sm:inline font-mono tabular-nums">
              Vit C {{ formatVal('vitaminC', store.selectedDateTotals().vitaminC) }}mg
            </span>
            <span class="hidden md:inline" aria-hidden="true">·</span>
            <span class="hidden md:inline font-mono tabular-nums">
              K {{ formatVal('potassium', store.selectedDateTotals().potassium) }}mg
            </span>
            <span class="hidden md:inline" aria-hidden="true">·</span>
            <span class="hidden md:inline font-mono tabular-nums">
              Na {{ formatVal('sodium', store.selectedDateTotals().sodium) }}mg
            </span>
            <span aria-hidden="true">·</span>
            <span class="font-mono tabular-nums text-sky-700 dark:text-sky-300 inline-flex items-center gap-1">
              <app-icon name="droplet" [size]="12"></app-icon>
              <span>{{ store.selectedDateTotalWater() }} {{ store.selectedDateTotalWater() === 1 ? 'glass' : 'glasses' }} ({{ waterLiters() }}L)</span>
            </span>
          </span>
          <app-icon
            [name]="expanded() ? 'chevron-up' : 'chevron-down'"
            [size]="16"
            customClass="shrink-0 ml-2"
          ></app-icon>
        </button>

        @if (expanded()) {
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 mt-3 border-t border-[#EDF2EF] dark:border-[#222B26]">
            @for (key of secondaryKeys; track key) {
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-1">
                  <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
                    {{ meta[key].label }}
                  </span>
                  <span class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
                    {{ percent(key) }}%
                  </span>
                </div>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ formatVal(key, store.selectedDateTotals()[key]) }}
                  <span class="text-[11px] font-normal text-[#526059] dark:text-[#9AA8A1]">
                    / {{ formatVal(key, store.targets()[key]) }} {{ meta[key].unit }}
                  </span>
                </p>
                <div class="h-1.5 w-full rounded-full bg-[#141C18]/12 dark:bg-white/14 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-300"
                    [class]="barFillClass(key)"
                    [style.width.%]="clampedPercent(key)"
                  ></div>
                </div>
                <p class="text-[11px]" [class]="statusTextClass(key)">
                  {{ statusText(key) }}
                </p>
              </div>
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class DailySummaryComponent {
  readonly store = inject(StoreService);
  @Output() editTargets = new EventEmitter<void>();

  readonly meta = NUTRIENT_META;
  readonly primaryKeys = PRIMARY_NUTRIENTS;
  readonly secondaryKeys = SECONDARY_NUTRIENTS;
  readonly expanded = signal(false);

  readonly dateHeading = computed(() => formatDateLabel(this.store.selectedDate()));
  readonly isToday = computed(() => this.store.selectedDate() === getTodayDateStr());
  readonly waterLiters = computed(() =>
    (this.store.selectedDateWaterMl() / 1000).toFixed(2).replace(/\.?0+$/, '') || '0'
  );

  readonly weekStrip = computed(() => {
    const today = getTodayDateStr();
    const selected = this.store.selectedDate();
    const anchor = selected > today ? selected : today;
    const days: Array<{ date: string; weekday: string; dayNum: number }> = [];
    for (let i = -5; i <= 0; i++) {
      const date = shiftDateStr(anchor, i);
      const chip = getShortDayChip(date);
      days.push({ date, ...chip });
    }
    return days;
  });

  onDatePick(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input?.value) {
      this.store.setDate(input.value);
    }
  }

  percent(key: NutrientKey): number {
    const target = this.store.targets()[key];
    const current = this.store.selectedDateTotals()[key];
    if (!target || target <= 0) return 0;
    return Math.round((current / target) * 100);
  }

  clampedPercent(key: NutrientKey): number {
    return Math.min(100, Math.max(0, this.percent(key)));
  }

  formatVal(key: NutrientKey, value: number): string {
    const dec = NUTRIENT_META[key].decimals;
    if (dec === 0) return Math.round(value || 0).toLocaleString('en-IN');
    return (value || 0).toFixed(dec);
  }

  remainingLabel(key: NutrientKey): string {
    const diff = this.store.targets()[key] - this.store.selectedDateTotals()[key];
    const unit = NUTRIENT_META[key].unit;
    if (diff >= 0) {
      return `${this.formatVal(key, diff)} ${unit} left`;
    }
    return `+${this.formatVal(key, Math.abs(diff))} ${unit} over`;
  }

  statusText(key: NutrientKey): string {
    const pct = this.percent(key);
    const isUpper = Boolean(NUTRIENT_META[key].upperLimit);
    if (isUpper) {
      if (pct === 0) return 'None yet';
      if (pct <= 80) return 'Within limit';
      if (pct <= 100) return 'Near limit';
      return 'Over limit';
    }
    if (pct === 0) return 'Not started';
    if (pct < 45) return 'Low';
    if (pct <= 108) return pct >= 85 ? 'Target met' : 'On track';
    return 'Over target';
  }

  statusTextClass(key: NutrientKey): string {
    const pct = this.percent(key);
    const isUpper = Boolean(NUTRIENT_META[key].upperLimit);
    if (isUpper) {
      if (pct > 100) return 'text-[#C43E3E] dark:text-[#F07878]';
      if (pct > 80) return 'text-[#B4690E] dark:text-[#E7A64B]';
      return 'text-[#526059] dark:text-[#9AA8A1]';
    }
    if (pct > 112) return 'text-[#B4690E] dark:text-[#E7A64B]';
    if (pct >= 85) return 'text-[#2E7D5B] dark:text-[#67A88C]';
    return 'text-[#526059] dark:text-[#9AA8A1]';
  }

  barFillClass(key: NutrientKey): string {
    const pct = this.percent(key);
    const isUpper = Boolean(NUTRIENT_META[key].upperLimit);
    if (isUpper) {
      if (pct > 100) return 'bg-[#C43E3E] dark:bg-[#E06464]';
      if (pct > 80) return 'bg-[#B4690E] dark:bg-[#E09B3D]';
      return 'bg-[#346250] dark:bg-[#67A88C]';
    }
    if (pct > 112) return 'bg-[#B4690E] dark:bg-[#E09B3D]';
    return 'bg-[#346250] dark:bg-[#67A88C]';
  }
}
