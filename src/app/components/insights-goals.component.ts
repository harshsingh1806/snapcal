import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { InsightsEngineService } from '../services/insights-engine.service';
import { ApiService } from '../services/api.service';
import {
  DailyInsightResult,
  OfflineTip,
  formatDateLabel,
  getShortDayChip,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-insights-goals',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 class="font-display text-2xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
            Health Insights &amp; 7-Day Goals
          </h2>
          <p class="text-sm text-[#526059] dark:text-[#9AA8A1] mt-1">
            Instant offline nutrition guidance for {{ activeDateLabel() }}, optional Gemini AI daily review, and local data controls.
          </p>
        </div>
        <button
          type="button"
          (click)="editTargets.emit()"
          class="self-start sm:self-auto min-h-[42px] px-4 rounded-xl border border-[#141C18]/18 dark:border-white/18 bg-white/15 dark:bg-[#060908]/22 backdrop-blur-[1.5px] text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/30 dark:hover:bg-white/10 inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <app-icon name="sliders" [size]="15"></app-icon>
          <span>Customize Daily Targets</span>
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- LEFT: Instant Offline Tips + Optional Gemini AI Daily Review -->
        <div class="lg:col-span-7 space-y-6">
          <!-- Instant Offline Rule-Based Insights -->
          <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8E4] dark:border-[#27312C]">
              <div>
                <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Instant Offline Nutrition Tips
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  Evaluated locally in real time · Works without internet
                </p>
              </div>
              <span class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1]">
                {{ offlineTips().length }} active
              </span>
            </div>

            <div class="divide-y divide-[#EDF2EF] dark:divide-[#222B26]">
              @for (tip of offlineTips(); track tip.id) {
                <div class="py-4 first:pt-1 last:pb-1 space-y-1">
                  <div class="flex items-center gap-2 text-xs">
                    <span class="font-semibold" [class]="severityClass(tip.severity)">
                      {{ tip.statusLabel }}
                    </span>
                    <span class="text-[#526059] dark:text-[#9AA8A1]" aria-hidden="true">·</span>
                    <span class="text-[#526059] dark:text-[#9AA8A1]">{{ tip.nutrientFocus }}</span>
                  </div>
                  <p class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    {{ tip.title }}
                  </p>
                  <p class="text-sm text-[#526059] dark:text-[#9AA8A1] leading-relaxed">
                    {{ tip.body }}
                  </p>
                </div>
              }
            </div>
          </section>

          <!-- Optional On-Demand Gemini AI Daily Review -->
          <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8E4] dark:border-[#27312C]">
              <div>
                <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Personalized Gemini AI Daily Review
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  On-demand coaching based on the exact meals you logged on {{ activeDateLabel() }}
                </p>
              </div>
              <button
                type="button"
                [disabled]="loadingAi() || store.selectedDateMeals().length === 0"
                (click)="requestAiReview()"
                class="h-10 px-4 rounded-xl bg-[#346250] hover:bg-[#284E3F] disabled:opacity-50 dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <app-icon name="sparkles" [size]="15"></app-icon>
                <span>
                  {{
                    loadingAi()
                      ? 'Analyzing day...'
                      : cachedReview()
                        ? isCacheStale()
                          ? 'Update AI Review'
                          : 'Refresh AI Review'
                        : 'Generate AI Review'
                  }}
                </span>
              </button>
            </div>

            @if (aiError()) {
              <div class="p-3.5 rounded-xl border border-[#C43E3E]/40 bg-[#C43E3E]/5 text-xs text-[#C43E3E] dark:text-[#F07878]">
                {{ aiError() }}
              </div>
            }

            @if (loadingAi()) {
              <div class="space-y-3 py-2">
                <div class="h-12 rounded-xl bg-[#F1F5F2] dark:bg-[#1E2622] animate-pulse"></div>
                <div class="h-20 rounded-xl bg-[#F1F5F2] dark:bg-[#1E2622] animate-pulse"></div>
              </div>
            } @else {
              @if (cachedReview(); as review) {
                <div class="space-y-4">
                  @if (isCacheStale()) {
                    <p class="text-xs text-[#B4690E] dark:text-[#E7A64B]">
                      Your meals or targets changed since this review was generated—click Update AI Review to refresh.
                    </p>
                  }

                  <p class="text-sm text-[#141C18] dark:text-[#EFF3F1] leading-relaxed">
                    {{ review.summary }}
                  </p>

                  @if (review.highlights.length > 0) {
                    <div class="bg-white/12 dark:bg-black/15 rounded-xl p-4 space-y-1.5">
                      <p class="text-xs font-semibold text-[#2E7D5B] dark:text-[#67A88C]">What went well</p>
                      <ul class="space-y-1 text-xs text-[#526059] dark:text-[#9AA8A1] list-disc pl-4">
                        @for (h of review.highlights; track h) {
                          <li>{{ h }}</li>
                        }
                      </ul>
                    </div>
                  }

                  <div class="divide-y divide-[#EDF2EF] dark:divide-[#222B26]">
                    @for (t of review.tips; track t.title) {
                      <div class="py-3 first:pt-1 last:pb-1 space-y-1">
                        <p class="text-xs font-medium text-[#346250] dark:text-[#67A88C]">
                          {{ t.nutrientFocus }}
                        </p>
                        <p class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                          {{ t.title }}
                        </p>
                        <p class="text-xs text-[#526059] dark:text-[#9AA8A1] leading-relaxed">
                          {{ t.body }}
                        </p>
                      </div>
                    }
                  </div>
                </div>
              } @else {
                <div class="py-6 text-center space-y-1.5">
                  <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]">
                    {{ store.selectedDateMeals().length === 0 ? 'Log at least one meal first' : 'Ready when you want a deeper daily review' }}
                  </p>
                  <p class="text-xs text-[#526059] dark:text-[#9AA8A1] max-w-md mx-auto">
                    Generate an on-demand AI review to get 3 practical suggestions tailored to your exact meals and micronutrient balance.
                  </p>
                </div>
              }
            }
          </section>
        </div>

        <!-- RIGHT: 7-Day Adherence Chart + Profile & Local Storage Settings -->
        <div class="lg:col-span-5 space-y-6">
          <!-- 7-Day Trend Card -->
          <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  7-Day Goal Trend
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  Ending {{ store.selectedDate() }}
                </p>
              </div>

              <div class="flex items-center gap-1 p-1 rounded-lg bg-white/12 dark:bg-white/8">
                @for (m of trendMetrics; track m.key) {
                  <button
                    type="button"
                    (click)="activeTrendMetric.set(m.key)"
                    class="px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap"
                    [class]="
                      activeTrendMetric() === m.key
                        ? 'bg-white/55 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1] shadow-xs'
                        : 'text-[#526059] dark:text-[#9AA8A1]'
                    "
                  >
                    {{ m.short }}
                  </button>
                }
              </div>
            </div>

            <!-- 7 Vertical Bars -->
            <div class="grid grid-cols-7 gap-2 items-end h-36 pt-4">
              @for (day of store.sevenDaySummary(); track day.date) {
                <button
                  type="button"
                  (click)="store.setDate(day.date)"
                  class="flex flex-col items-center justify-end h-full gap-1.5 group"
                  [title]="day.date + ': ' + metricPctForDay(day) + '%'"
                >
                  <span class="font-mono tabular-nums text-[10px] text-[#526059] dark:text-[#9AA8A1]">
                    {{ day.mealCount > 0 ? metricPctForDay(day) + '%' : '—' }}
                  </span>
                  <div class="w-full max-w-[28px] h-24 rounded-lg bg-[#141C18]/10 dark:bg-white/12 flex items-end overflow-hidden">
                    <div
                      class="w-full rounded-t-md transition-all duration-300"
                      [class]="
                        day.date === store.selectedDate()
                          ? 'bg-[#346250] dark:bg-[#67A88C]'
                          : 'bg-[#346250]/55 dark:bg-[#67A88C]/55 group-hover:bg-[#346250] dark:group-hover:bg-[#67A88C]'
                      "
                      [style.height.%]="Math.min(100, metricPctForDay(day))"
                    ></div>
                  </div>
                  <span
                    class="text-[11px] font-mono tabular-nums"
                    [class]="
                      day.date === store.selectedDate()
                        ? 'font-semibold text-[#141C18] dark:text-[#EFF3F1]'
                        : 'text-[#526059] dark:text-[#9AA8A1]'
                    "
                  >
                    {{ shortDay(day.date) }}
                  </span>
                </button>
              }
            </div>

            <!-- 7-Day Averages -->
            <div class="grid grid-cols-2 gap-3 pt-4 border-t border-[#E2E8E4] dark:border-[#27312C] text-xs">
              <div>
                <p class="text-[#526059] dark:text-[#9AA8A1]">Avg Calories</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ store.sevenDayAverages().calories }} kcal
                </p>
              </div>
              <div>
                <p class="text-[#526059] dark:text-[#9AA8A1]">Avg Protein</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ store.sevenDayAverages().protein }} g
                </p>
              </div>
              <div>
                <p class="text-[#526059] dark:text-[#9AA8A1]">Avg Iron</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ store.sevenDayAverages().iron }} mg
                </p>
              </div>
              <div>
                <p class="text-[#526059] dark:text-[#9AA8A1]">Avg Calcium</p>
                <p class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ store.sevenDayAverages().calcium }} mg
                </p>
              </div>
            </div>
          </section>

          <!-- Local Profile & Backup Settings -->
          <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
              Profile &amp; Local Storage
            </h3>

            <form (ngSubmit)="saveProfileName()" class="flex gap-2">
              <input
                type="text"
                name="editProfileName"
                [ngModel]="nameDraft()"
                (ngModelChange)="nameDraft.set($event)"
                placeholder="Your first name"
                class="flex-1 h-10 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] text-sm text-[#141C18] dark:text-[#EFF3F1]"
                aria-label="Edit your first name"
              />
              <button
                type="submit"
                class="h-10 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] whitespace-nowrap"
              >
                Save Name
              </button>
            </form>

            <div class="flex items-center justify-between py-2 border-y border-[#E2E8E4] dark:border-[#27312C] text-sm">
              <div>
                <p class="font-medium text-[#141C18] dark:text-[#EFF3F1]">Appearance</p>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  {{ store.theme() === 'dark' ? 'Dark charcoal mode active' : 'Crisp white & sage mode active' }}
                </p>
              </div>
              <button
                type="button"
                (click)="store.toggleTheme()"
                class="h-10 px-3.5 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] inline-flex items-center gap-1.5"
              >
                <app-icon [name]="store.theme() === 'dark' ? 'sun' : 'moon'" [size]="15"></app-icon>
                <span>Switch to {{ store.theme() === 'dark' ? 'Light' : 'Dark' }}</span>
              </button>
            </div>

            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                (click)="exportBackup()"
                class="h-10 px-3.5 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] inline-flex items-center gap-1.5"
              >
                <app-icon name="download" [size]="14"></app-icon>
                <span>Export JSON Backup</span>
              </button>

              <label class="h-10 px-3.5 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] inline-flex items-center gap-1.5 cursor-pointer">
                <app-icon name="upload" [size]="14"></app-icon>
                <span>Restore Backup</span>
                <input type="file" accept="application/json" class="hidden" (change)="importBackup($event)" />
              </label>
            </div>

            @if (backupError()) {
              <p class="text-xs text-[#C43E3E] dark:text-[#F07878]">{{ backupError() }}</p>
            }

            <div class="pt-3 border-t border-[#E2E8E4] dark:border-[#27312C]">
              @if (!confirmingReset()) {
                <button
                  type="button"
                  (click)="confirmingReset.set(true)"
                  class="text-xs font-medium text-[#C43E3E] dark:text-[#F07878] hover:underline"
                >
                  Clear all local SnapCal data
                </button>
              } @else {
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="text-[#C43E3E] dark:text-[#F07878] font-medium">Delete all logs &amp; reset profile?</span>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      (click)="confirmingReset.set(false)"
                      class="px-2.5 py-1 rounded-lg border border-[#E2E8E4] dark:border-[#27312C] text-[#526059]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      (click)="store.resetAllData()"
                      class="px-2.5 py-1 rounded-lg bg-[#C43E3E] text-white font-semibold"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              }
            </div>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class InsightsGoalsComponent {
  readonly store = inject(StoreService);
  readonly insightsEngine = inject(InsightsEngineService);
  readonly api = inject(ApiService);
  @Output() editTargets = new EventEmitter<void>();

  readonly Math = Math;
  readonly trendMetrics: Array<{ key: 'caloriePct' | 'proteinPct' | 'ironPct' | 'calciumPct'; short: string }> = [
    { key: 'caloriePct', short: 'Cal' },
    { key: 'proteinPct', short: 'Pro' },
    { key: 'ironPct', short: 'Iron' },
    { key: 'calciumPct', short: 'Calc' },
  ];

  readonly activeTrendMetric = signal<'caloriePct' | 'proteinPct' | 'ironPct' | 'calciumPct'>('caloriePct');
  readonly loadingAi = signal(false);
  readonly aiError = signal('');
  readonly backupError = signal('');
  readonly confirmingReset = signal(false);
  readonly nameDraft = signal(this.store.profile()?.name ?? '');

  readonly activeDateLabel = computed(() => formatDateLabel(this.store.selectedDate()));

  readonly offlineTips = computed<OfflineTip[]>(() =>
    this.insightsEngine.generateOfflineTips(
      this.store.selectedDateTotals(),
      this.store.targets(),
      this.store.selectedDateMeals()
    )
  );

  readonly cachedReview = computed<DailyInsightResult | null>(() => {
    const date = this.store.selectedDate();
    return this.store.insightCache()[date] ?? null;
  });

  readonly isCacheStale = computed<boolean>(() => {
    const cached = this.cachedReview();
    if (!cached) return false;
    return cached.signatureHash !== this.store.selectedDateSignature();
  });

  severityClass(severity: OfflineTip['severity']): string {
    if (severity === 'good') return 'text-[#2E7D5B] dark:text-[#67A88C]';
    if (severity === 'caution') return 'text-[#B4690E] dark:text-[#E7A64B]';
    return 'text-[#346250] dark:text-[#67A88C]';
  }

  metricPctForDay(day: { caloriePct: number; proteinPct: number; ironPct: number; calciumPct: number }): number {
    return day[this.activeTrendMetric()];
  }

  shortDay(dateStr: string): string {
    return getShortDayChip(dateStr).weekday;
  }

  async requestAiReview(): Promise<void> {
    this.aiError.set('');
    this.loadingAi.set(true);
    try {
      const result = await this.api.generateDailyReview({
        userName: this.store.profile()?.name || 'User',
        date: this.store.selectedDate(),
        totals: this.store.selectedDateTotals(),
        targets: this.store.targets(),
        meals: this.store.selectedDateMeals(),
        signatureHash: this.store.selectedDateSignature(),
      });
      this.store.saveDailyInsight(this.store.selectedDate(), result);
    } catch (err) {
      this.aiError.set(err instanceof Error ? err.message : 'Unable to generate AI daily review right now.');
    } finally {
      this.loadingAi.set(false);
    }
  }

  saveProfileName(): void {
    const clean = this.nameDraft().trim();
    if (clean) {
      this.store.updateName(clean);
    }
  }

  exportBackup(): void {
    const json = this.store.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snapcal-backup-${this.store.selectedDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.store.showToast('Backup downloaded');
  }

  async importBackup(event: Event): Promise<void> {
    this.backupError.set('');
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = this.store.importBackupJson(text);
      if (!res.ok && res.error) {
        this.backupError.set(res.error);
      } else {
        this.nameDraft.set(this.store.profile()?.name ?? '');
      }
    } catch {
      this.backupError.set('Could not read selected file.');
    }
    input.value = '';
  }
}
