import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService } from './services/store.service';
import { PlateBuilderService } from './services/plate-builder.service';
import { InsightsEngineService } from './services/insights-engine.service';
import { MealEntry, MealType, formatDateLabel } from './models/nutrition.models';
import { OnboardingComponent } from './components/onboarding.component';
import { DailySummaryComponent } from './components/daily-summary.component';
import { PhotoSnapComponent } from './components/photo-snap.component';
import { ManualEntryComponent } from './components/manual-entry.component';
import { BarcodeScannerComponent } from './components/barcode-scanner.component';
import { InsightsGoalsComponent } from './components/insights-goals.component';
import { BodyTrackerComponent } from './components/body-tracker.component';
import { TargetModalComponent } from './components/target-modal.component';
import { IconComponent } from './components/icon.component';
import { AmbientBackgroundComponent } from './components/ambient-background.component';

type ActiveTab = 'today' | 'snap' | 'manual' | 'barcode' | 'body' | 'insights';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    OnboardingComponent,
    DailySummaryComponent,
    PhotoSnapComponent,
    ManualEntryComponent,
    BarcodeScannerComponent,
    InsightsGoalsComponent,
    BodyTrackerComponent,
    TargetModalComponent,
    IconComponent,
    AmbientBackgroundComponent,
  ],
  template: `
    <app-ambient-background></app-ambient-background>
    <div class="relative z-10 min-h-screen">
    @if (!store.isOnboarded()) {
      <app-onboarding></app-onboarding>
    } @else {
      <div class="min-h-screen text-[#141C18] dark:text-[#EFF3F1] pb-24 md:pb-12">
        <!-- DESKTOP 3-ZONE TOP BAR CONTRACT (Brand — 4 Single-Line Nav Links — 1 Primary CTA) -->
        <header class="sticky top-0 z-30 bg-white/18 dark:bg-[#050807]/25 backdrop-blur-xs border-b border-[#141C18]/15 dark:border-white/15">
          <div class="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
            <!-- Zone 1: Single text element wordmark -->
            <button
              type="button"
              (click)="activeTab.set('today')"
              class="font-display text-lg font-bold tracking-tight text-[#141C18] dark:text-[#EFF3F1] whitespace-nowrap shrink-0"
            >
              SnapCal
            </button>

            <!-- Zone 2: 4 Clean Single-Line Nav Links (Desktop) -->
            <nav class="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
              <button
                type="button"
                (click)="activeTab.set('today')"
                class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0"
                [class]="
                  activeTab() === 'today'
                    ? 'border-[#346250] dark:border-[#67A88C] text-[#141C18] dark:text-[#EFF3F1]'
                    : 'border-transparent text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                "
              >
                Today
              </button>
              <button
                type="button"
                (click)="activeTab.set('manual')"
                class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0"
                [class]="
                  activeTab() === 'manual'
                    ? 'border-[#346250] dark:border-[#67A88C] text-[#141C18] dark:text-[#EFF3F1]'
                    : 'border-transparent text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                "
              >
                Manual &amp; Plate{{ plate.itemCount() > 0 ? ' (' + plate.itemCount() + ')' : '' }}
              </button>
              <button
                type="button"
                (click)="activeTab.set('barcode')"
                class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0"
                [class]="
                  activeTab() === 'barcode'
                    ? 'border-[#346250] dark:border-[#67A88C] text-[#141C18] dark:text-[#EFF3F1]'
                    : 'border-transparent text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                "
              >
                Barcode
              </button>
              <button
                type="button"
                (click)="activeTab.set('body')"
                class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0"
                [class]="
                  activeTab() === 'body'
                    ? 'border-[#346250] dark:border-[#67A88C] text-[#141C18] dark:text-[#EFF3F1]'
                    : 'border-transparent text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                "
              >
                Body &amp; Burn
              </button>
              <button
                type="button"
                (click)="activeTab.set('insights')"
                class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0"
                [class]="
                  activeTab() === 'insights'
                    ? 'border-[#346250] dark:border-[#67A88C] text-[#141C18] dark:text-[#EFF3F1]'
                    : 'border-transparent text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                "
              >
                Insights
              </button>
            </nav>

            <!-- Zone 3: 1 Primary Action -->
            <div class="flex items-center shrink-0">
              <button
                type="button"
                (click)="activeTab.set('snap')"
                class="h-10 px-4 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <app-icon name="camera" [size]="15"></app-icon>
                <span>Snap Food</span>
              </button>
            </div>
          </div>
        </header>

        <!-- MAIN WORKSPACE -->
        <main class="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
          <!-- Workspace Sub-Header (Greeting & Theme Toggle — cleanly below top bar) -->
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <h1 class="font-display text-lg sm:text-xl font-bold text-[#141C18] dark:text-[#EFF3F1] truncate">
                Hi, {{ store.profile()?.name }}
              </h1>
              <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                {{ activeDateHeading() }} · {{ store.selectedDateMeals().length }} {{ store.selectedDateMeals().length === 1 ? 'meal' : 'meals' }} · {{ store.selectedDateTotalWater() }} {{ store.selectedDateTotalWater() === 1 ? 'glass' : 'glasses' }} of water
              </p>
            </div>

            <button
              type="button"
              (click)="store.toggleTheme()"
              class="min-h-[40px] px-3 rounded-xl border border-[#141C18]/18 dark:border-white/18 bg-white/15 dark:bg-[#060908]/22 backdrop-blur-[1.5px] text-xs font-medium text-[#2A3630] dark:text-[#C8D4CE] hover:bg-white/30 dark:hover:bg-white/10 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              aria-label="Toggle light and dark theme"
            >
              <app-icon [name]="store.theme() === 'dark' ? 'sun' : 'moon'" [size]="15"></app-icon>
              <span class="hidden sm:inline">{{ store.theme() === 'dark' ? 'Light Mode' : 'Dark Mode' }}</span>
            </button>
          </div>

          <!-- DAILY SUMMARY HERO (Always visible on Today view) -->
          @if (activeTab() === 'today') {
            <app-daily-summary (editTargets)="showTargetModal.set(true)"></app-daily-summary>

            <!-- 2-COLUMN WORKSPACE: Meal Timeline (Left 7 cols) + Quick Actions & Live Tips Rail (Right 5 cols) -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <!-- Daily Breakdown: Morning, Afternoon, Evening, Night + Water per Slot -->
              <section class="lg:col-span-7 space-y-4" aria-label="Daily food and water breakdown">
                <div class="flex items-center justify-between gap-2 px-1">
                  <div>
                    <h2 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      Daily Intake Breakdown
                    </h2>
                    <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                      Morning, afternoon, evening &amp; night meals with glass-of-water tracking
                    </p>
                  </div>
                  <span class="font-mono tabular-nums text-xs font-medium text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5 whitespace-nowrap">
                    <app-icon name="droplet" [size]="14"></app-icon>
                    <span>{{ store.selectedDateTotalWater() }} {{ store.selectedDateTotalWater() === 1 ? 'glass' : 'glasses' }} ({{ formatWaterLiters(store.selectedDateWaterMl()) }} L)</span>
                  </span>
                </div>

                @for (slot of store.selectedDateSlotBreakdown(); track slot.id) {
                  <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-4 sm:p-5 space-y-3.5">
                    <!-- Slot Header -->
                    <div class="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#141C18]/10 dark:border-white/10">
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="w-9 h-9 rounded-xl bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#346250] dark:text-[#67A88C] flex items-center justify-center shrink-0">
                          <app-icon [name]="slot.icon" [size]="18"></app-icon>
                        </span>
                        <div class="min-w-0">
                          <div class="flex items-center gap-2">
                            <h3 class="font-display text-sm sm:text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                              {{ slot.label }}
                            </h3>
                            <span class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1]">
                              · {{ slot.totals.calories }} kcal
                            </span>
                          </div>
                          <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1] truncate">
                            @if (slot.meals.length > 0) {
                              <span class="font-mono tabular-nums">
                                P {{ slot.totals.protein }}g · Fe {{ slot.totals.iron }}mg · Ca {{ slot.totals.calcium }}mg
                              </span>
                            } @else {
                              {{ slot.subtitle }}
                            }
                          </p>
                        </div>
                      </div>

                      <div class="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          (click)="openLogForSlot(slot.id, 'snap')"
                          class="h-8 px-2.5 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/12 dark:bg-black/15 hover:bg-white/30 dark:hover:bg-white/10 text-[11px] font-medium text-[#141C18] dark:text-[#EFF3F1] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          [attr.aria-label]="'Snap food for ' + slot.label"
                        >
                          <app-icon name="camera" [size]="13"></app-icon>
                          <span>Snap</span>
                        </button>
                        <button
                          type="button"
                          (click)="openLogForSlot(slot.id, 'manual')"
                          class="h-8 px-2.5 rounded-lg bg-[#346250]/12 dark:bg-[#67A88C]/18 hover:bg-[#346250]/20 dark:hover:bg-[#67A88C]/28 text-[11px] font-semibold text-[#346250] dark:text-[#67A88C] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          [attr.aria-label]="'Add food for ' + slot.label"
                        >
                          <app-icon name="plus" [size]="13"></app-icon>
                          <span>Add Food</span>
                        </button>
                      </div>
                    </div>

                    <!-- Water Intake Row for this Time of Day -->
                    <div class="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-white/10 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/12">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <app-icon name="droplet" [size]="15" customClass="text-sky-600 dark:text-sky-400 shrink-0"></app-icon>
                        <div class="min-w-0">
                          <p class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] leading-tight">
                            Water
                            <span class="font-mono tabular-nums font-normal text-[#526059] dark:text-[#9AA8A1] ml-1">
                              {{ slot.waterGlasses }} {{ slot.waterGlasses === 1 ? 'glass' : 'glasses' }} · {{ slot.waterMl }} ml
                            </span>
                          </p>
                          <!-- Quick visual glass indicators (tap any glass 1-4 to set directly) -->
                          <div class="flex items-center gap-1 mt-1" aria-hidden="true">
                            @for (idx of waterDots; track idx) {
                              <button
                                type="button"
                                tabindex="-1"
                                (click)="store.setWater(slot.id, slot.waterGlasses === idx ? idx - 1 : idx)"
                                class="h-1.5 w-4 rounded-full transition-colors"
                                [class]="
                                  slot.waterGlasses >= idx
                                    ? 'bg-sky-500 dark:bg-sky-400'
                                    : 'bg-[#141C18]/12 dark:bg-white/15 hover:bg-sky-500/40'
                                "
                              ></button>
                            }
                            @if (slot.waterGlasses > 4) {
                              <span class="font-mono tabular-nums text-[10px] text-sky-600 dark:text-sky-400 ml-0.5">
                                +{{ slot.waterGlasses - 4 }}
                              </span>
                            }
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          (click)="store.adjustWater(slot.id, -1)"
                          [disabled]="slot.waterGlasses === 0"
                          class="w-8 h-8 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/35 dark:hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center text-[#141C18] dark:text-[#EFF3F1] transition-colors"
                          [attr.aria-label]="'Decrease glasses of water for ' + slot.label"
                        >
                          <app-icon name="minus" [size]="14"></app-icon>
                        </button>
                        <span class="w-7 text-center font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                          {{ slot.waterGlasses }}
                        </span>
                        <button
                          type="button"
                          (click)="store.adjustWater(slot.id, 1)"
                          class="w-8 h-8 rounded-lg border border-sky-600/35 dark:border-sky-400/35 bg-sky-500/12 dark:bg-sky-400/15 hover:bg-sky-500/22 dark:hover:bg-sky-400/25 inline-flex items-center justify-center text-sky-700 dark:text-sky-300 transition-colors"
                          [attr.aria-label]="'Increase glasses of water for ' + slot.label"
                        >
                          <app-icon name="plus" [size]="14"></app-icon>
                        </button>
                      </div>
                    </div>

                    <!-- Meals Logged in this Slot -->
                    @if (slot.meals.length === 0) {
                      <p class="text-xs text-[#526059] dark:text-[#9AA8A1] px-1">
                        No food logged for {{ slot.label.toLowerCase() }} yet.
                      </p>
                    } @else {
                      <div class="divide-y divide-[#141C18]/10 dark:divide-white/10">
                        @for (meal of slot.meals; track meal.id) {
                          <div class="py-3 first:pt-0.5 last:pb-0.5">
                            <div class="flex items-start justify-between gap-3">
                              <button
                                type="button"
                                (click)="toggleMealExpand(meal.id)"
                                class="flex items-start gap-3 text-left min-w-0 flex-1"
                              >
                                @if (meal.photoThumbnail) {
                                  <img
                                    [src]="meal.photoThumbnail"
                                    [alt]="meal.title"
                                    class="w-11 h-11 rounded-xl object-cover border border-[#141C18]/15 dark:border-white/15 shrink-0"
                                  />
                                }
                                <div class="min-w-0 flex-1">
                                  <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">
                                    <span class="font-mono tabular-nums">{{ formatTime(meal.createdAt) }}</span>
                                    <span aria-hidden="true"> · </span>
                                    <span class="font-mono tabular-nums">{{ meal.items.length }} {{ meal.items.length === 1 ? 'item' : 'items' }}</span>
                                  </p>
                                  <p class="font-display text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] truncate mt-0.5">
                                    {{ meal.title }}
                                  </p>
                                  <p class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1] mt-0.5">
                                    <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ meal.totals.calories }} kcal</strong>
                                    · P {{ meal.totals.protein }}g · Fe {{ meal.totals.iron }}mg · Ca {{ meal.totals.calcium }}mg
                                  </p>
                                </div>
                              </button>

                              <div class="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  (click)="toggleMealExpand(meal.id)"
                                  class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526059] dark:text-[#9AA8A1] hover:bg-white/25 dark:hover:bg-white/10"
                                  aria-label="Toggle meal breakdown"
                                >
                                  <app-icon [name]="isMealExpanded(meal.id) ? 'chevron-up' : 'chevron-down'" [size]="15"></app-icon>
                                </button>
                                <button
                                  type="button"
                                  (click)="store.deleteMeal(meal.id)"
                                  class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526059] dark:text-[#9AA8A1] hover:text-[#C43E3E] dark:hover:text-[#F07878] hover:bg-white/25 dark:hover:bg-white/10"
                                  aria-label="Delete meal"
                                >
                                  <app-icon name="trash" [size]="14"></app-icon>
                                </button>
                              </div>
                            </div>

                            @if (isMealExpanded(meal.id)) {
                              <div class="mt-2.5 pt-2.5 border-t border-[#141C18]/10 dark:border-white/10 space-y-2">
                                @for (it of meal.items; track it.id) {
                                  <div class="flex items-center justify-between gap-2 text-xs">
                                    <div class="min-w-0">
                                      <span class="font-medium text-[#141C18] dark:text-[#EFF3F1]">{{ it.name }}</span>
                                      <span class="font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                                        · {{ it.quantity }} {{ it.unit }} ({{ it.grams }}g)
                                      </span>
                                    </div>
                                    <span class="font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1] shrink-0">
                                      {{ it.nutrients.calories }} kcal · P {{ it.nutrients.protein }}g
                                    </span>
                                  </div>
                                }
                                <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-[#141C18]/10 dark:border-white/10 text-[11px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                                  <span>Carbs {{ meal.totals.carbs }}g</span>
                                  <span>Fat {{ meal.totals.fat }}g</span>
                                  <span>Fiber {{ meal.totals.fiber }}g</span>
                                  <span>Vit C {{ meal.totals.vitaminC }}mg</span>
                                  <span>K {{ meal.totals.potassium }}mg</span>
                                  <span>Na {{ meal.totals.sodium }}mg</span>
                                </div>
                              </div>
                            }
                          </div>
                        }
                      </div>
                    }
                  </div>
                }
              </section>

              <!-- Right Rail: Quick Log Methods + Live Offline Insight Preview -->
              <aside class="lg:col-span-5 space-y-5">
                <!-- Fast Entry Methods -->
                <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 space-y-3">
                  <h2 class="font-display text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    Quick Log a Meal
                  </h2>
                  <div class="divide-y divide-[#EDF2EF] dark:divide-[#222B26]">
                    <button
                      type="button"
                      (click)="activeTab.set('snap')"
                      class="w-full py-3 first:pt-1 flex items-center justify-between gap-3 text-left group"
                    >
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="w-9 h-9 rounded-xl bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#346250] dark:text-[#67A88C] flex items-center justify-center shrink-0">
                          <app-icon name="camera" [size]="17"></app-icon>
                        </span>
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] group-hover:text-[#346250] dark:group-hover:text-[#67A88C] transition-colors">
                            Photo → Weight Only
                          </p>
                          <p class="text-xs text-[#526059] dark:text-[#9AA8A1] truncate">
                            Identify dal, roti &amp; sabzi, enter grams
                          </p>
                        </div>
                      </div>
                      <app-icon name="chevron-right" [size]="16" customClass="text-[#526059] shrink-0"></app-icon>
                    </button>

                    <button
                      type="button"
                      (click)="activeTab.set('manual')"
                      class="w-full py-3 flex items-center justify-between gap-3 text-left group"
                    >
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="w-9 h-9 rounded-xl bg-white/18 dark:bg-white/10 text-[#141C18] dark:text-[#EFF3F1] flex items-center justify-center shrink-0">
                          <app-icon name="utensils" [size]="17"></app-icon>
                        </span>
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] group-hover:text-[#346250] dark:group-hover:text-[#67A88C] transition-colors">
                            Indian Foods &amp; Plate Builder
                          </p>
                          <p class="text-xs text-[#526059] dark:text-[#9AA8A1] truncate">
                            124 offline dishes · katori, roti, g, oz
                          </p>
                        </div>
                      </div>
                      <app-icon name="chevron-right" [size]="16" customClass="text-[#526059] shrink-0"></app-icon>
                    </button>

                    <button
                      type="button"
                      (click)="activeTab.set('barcode')"
                      class="w-full py-3 last:pb-1 flex items-center justify-between gap-3 text-left group"
                    >
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="w-9 h-9 rounded-xl bg-white/18 dark:bg-white/10 text-[#141C18] dark:text-[#EFF3F1] flex items-center justify-center shrink-0">
                          <app-icon name="barcode" [size]="17"></app-icon>
                        </span>
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] group-hover:text-[#346250] dark:group-hover:text-[#67A88C] transition-colors">
                            Barcode &amp; Label Scan
                          </p>
                          <p class="text-xs text-[#526059] dark:text-[#9AA8A1] truncate">
                            Open Food Facts + Gemini label fallback
                          </p>
                        </div>
                      </div>
                      <app-icon name="chevron-right" [size]="16" customClass="text-[#526059] shrink-0"></app-icon>
                    </button>
                  </div>
                </div>

                <!-- Body, BMI & Calorie Burn Quick Card -->
                <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <h2 class="font-display text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      Body, BMI &amp; Calorie Burn
                    </h2>
                    <button
                      type="button"
                      (click)="activeTab.set('body')"
                      class="text-xs font-medium text-[#346250] dark:text-[#67A88C] hover:underline whitespace-nowrap"
                    >
                      Track &amp; Edit
                    </button>
                  </div>
                  <div class="grid grid-cols-2 gap-2.5">
                    <div class="rounded-xl bg-white/10 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/12 p-3">
                      <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">BMI</p>
                      <p class="font-mono tabular-nums text-lg font-bold text-[#141C18] dark:text-[#EFF3F1] mt-0.5">
                        {{ store.currentBmi() !== null ? store.currentBmi()!.toFixed(1) : '—' }}
                      </p>
                      <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
                        @if (store.bodyProfile().weightKg && store.bodyProfile().heightCm) {
                          {{ store.bodyProfile().weightKg }} kg · {{ store.bodyProfile().heightCm }} cm
                        } @else {
                          Set height &amp; weight
                        }
                      </p>
                    </div>
                    <div class="rounded-xl bg-white/10 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/12 p-3">
                      <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Daily Burn</p>
                      <p class="font-mono tabular-nums text-lg font-bold text-[#141C18] dark:text-[#EFF3F1] mt-0.5">
                        {{ store.selectedDateBurn().totalBurn }} <span class="text-[11px] font-normal">kcal</span>
                      </p>
                      <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
                        {{ store.selectedDateActivity().sleepHours }}h · {{ store.selectedDateActivity().steps }} steps
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Live Offline Insight Preview -->
                <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <h2 class="font-display text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      Today's Health Insight
                    </h2>
                    <button
                      type="button"
                      (click)="activeTab.set('insights')"
                      class="text-xs font-medium text-[#346250] dark:text-[#67A88C] hover:underline whitespace-nowrap"
                    >
                      All insights &amp; AI review
                    </button>
                  </div>
                  @for (tip of topOfflineTips(); track tip.id) {
                    <div class="pt-2 border-t border-[#EDF2EF] dark:border-[#222B26] first:border-t-0 first:pt-0 space-y-1">
                      <p class="text-[11px] font-semibold text-[#346250] dark:text-[#67A88C]">
                        {{ tip.statusLabel }} · {{ tip.nutrientFocus }}
                      </p>
                      <p class="text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                        {{ tip.title }}
                      </p>
                      <p class="text-xs text-[#526059] dark:text-[#9AA8A1] leading-relaxed">
                        {{ tip.body }}
                      </p>
                    </div>
                  }
                </div>
              </aside>
            </div>
          }

          @if (activeTab() === 'snap') {
            <app-photo-snap
              (mealSaved)="activeTab.set('today')"
              (switchToManual)="activeTab.set('manual')"
            ></app-photo-snap>
          }

          @if (activeTab() === 'manual') {
            <app-manual-entry (mealSaved)="activeTab.set('today')"></app-manual-entry>
          }

          @if (activeTab() === 'barcode') {
            <app-barcode-scanner
              (mealSaved)="activeTab.set('today')"
              (switchToManual)="activeTab.set('manual')"
            ></app-barcode-scanner>
          }

          @if (activeTab() === 'body') {
            <app-body-tracker></app-body-tracker>
          }

          @if (activeTab() === 'insights') {
            <app-insights-goals (editTargets)="showTargetModal.set(true)"></app-insights-goals>
          }
        </main>

        <!-- MOBILE THUMB-ZONE FIXED BOTTOM NAV (<= 60px, total mobile fixed chrome <= 14% viewport) -->
        <nav
          class="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-white/20 dark:bg-[#050807]/28 backdrop-blur-xs border-t border-[#141C18]/15 dark:border-white/15 grid grid-cols-6 items-center px-1"
          aria-label="Mobile navigation"
        >
          <button
            type="button"
            (click)="activeTab.set('today')"
            class="flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors"
            [class]="activeTab() === 'today' ? 'text-[#346250] dark:text-[#67A88C]' : 'text-[#526059] dark:text-[#9AA8A1]'"
          >
            <app-icon name="home" [size]="19"></app-icon>
            <span class="mt-0.5">Today</span>
          </button>

          <button
            type="button"
            (click)="activeTab.set('snap')"
            class="flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors"
            [class]="activeTab() === 'snap' ? 'text-[#346250] dark:text-[#67A88C]' : 'text-[#526059] dark:text-[#9AA8A1]'"
          >
            <app-icon name="camera" [size]="19"></app-icon>
            <span class="mt-0.5">Snap</span>
          </button>

          <button
            type="button"
            (click)="activeTab.set('manual')"
            class="flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors"
            [class]="activeTab() === 'manual' ? 'text-[#346250] dark:text-[#67A88C]' : 'text-[#526059] dark:text-[#9AA8A1]'"
          >
            <app-icon name="utensils" [size]="19"></app-icon>
            <span class="mt-0.5">Foods</span>
          </button>

          <button
            type="button"
            (click)="activeTab.set('barcode')"
            class="flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors"
            [class]="activeTab() === 'barcode' ? 'text-[#346250] dark:text-[#67A88C]' : 'text-[#526059] dark:text-[#9AA8A1]'"
          >
            <app-icon name="barcode" [size]="19"></app-icon>
            <span class="mt-0.5">Scan</span>
          </button>

          <button
            type="button"
            (click)="activeTab.set('body')"
            class="flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors"
            [class]="activeTab() === 'body' ? 'text-[#346250] dark:text-[#67A88C]' : 'text-[#526059] dark:text-[#9AA8A1]'"
          >
            <app-icon name="activity" [size]="19"></app-icon>
            <span class="mt-0.5">Body</span>
          </button>

          <button
            type="button"
            (click)="activeTab.set('insights')"
            class="flex flex-col items-center justify-center min-h-[48px] text-[10px] font-medium transition-colors"
            [class]="activeTab() === 'insights' ? 'text-[#346250] dark:text-[#67A88C]' : 'text-[#526059] dark:text-[#9AA8A1]'"
          >
            <app-icon name="chart" [size]="19"></app-icon>
            <span class="mt-0.5">Insights</span>
          </button>
        </nav>

        <!-- TARGET CUSTOMIZER MODAL -->
        @if (showTargetModal()) {
          <app-target-modal (close)="showTargetModal.set(false)"></app-target-modal>
        }

        <!-- TOAST WITH UNDO SUPPORT -->
        @if (store.toast(); as toast) {
          <div
            role="status"
            aria-live="polite"
            class="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-md z-50 bg-[#141C18] dark:bg-[#EFF3F1] text-white dark:text-[#101412] rounded-xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-xs font-medium"
          >
            <span class="truncate">{{ toast.text }}</span>
            <div class="flex items-center gap-2 shrink-0">
              @if (toast.undoMeal) {
                <button
                  type="button"
                  (click)="store.restoreMeal(toast.undoMeal)"
                  class="px-2.5 py-1 rounded-lg bg-[#67A88C] dark:bg-[#346250] text-[#0E1512] dark:text-white font-semibold"
                >
                  Undo
                </button>
              }
              <button
                type="button"
                (click)="store.dismissToast()"
                class="opacity-70 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <app-icon name="x" [size]="15"></app-icon>
              </button>
            </div>
          </div>
        }
      </div>
    }
    </div>
  `,
})
export class AppComponent {
  readonly store = inject(StoreService);
  readonly plate = inject(PlateBuilderService);
  readonly insightsEngine = inject(InsightsEngineService);

  readonly activeTab = signal<ActiveTab>('today');
  readonly showTargetModal = signal(false);
  readonly expandedMeals = signal<Record<string, boolean>>({});
  readonly waterDots = [1, 2, 3, 4];

  readonly activeDateHeading = computed(() => formatDateLabel(this.store.selectedDate()));

  readonly topOfflineTips = computed(() =>
    this.insightsEngine
      .generateOfflineTips(
        this.store.selectedDateTotals(),
        this.store.targets(),
        this.store.selectedDateMeals()
      )
      .slice(0, 2)
  );

  openLogForSlot(slot: MealType, tab: 'snap' | 'manual'): void {
    this.store.preferredLogSlot.set(slot);
    this.activeTab.set(tab);
  }

  formatWaterLiters(ml: number): string {
    return (ml / 1000).toFixed(2).replace(/\.?0+$/, '') || '0';
  }

  toggleMealExpand(id: string): void {
    this.expandedMeals.update((map) => ({ ...map, [id]: !map[id] }));
  }

  isMealExpanded(id: string): boolean {
    return Boolean(this.expandedMeals()[id]);
  }

  formatTime(iso: string): string {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }
}
