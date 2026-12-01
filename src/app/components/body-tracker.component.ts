import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import {
  BiologicalSex,
  ExerciseLevel,
  calculateBmi,
  formatDateLabel,
  getBmiMeta,
  getHealthyWeightRange,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-body-tracker',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6">
      <!-- Page Header + Date Switcher -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#141C18] dark:text-[#EFF3F1]">
            Body, BMI &amp; Daily Calorie Burn
          </h2>
          <p class="text-xs sm:text-sm text-[#526059] dark:text-[#9AA8A1]">
            Store your personal stats, track height/weight/BMI history, and estimate daily calorie expense from sleep, steps &amp; exercise.
          </p>
        </div>

        <div class="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            (click)="store.shiftDate(-1)"
            class="h-10 w-10 rounded-xl border border-[#141C18]/18 dark:border-white/18 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] inline-flex items-center justify-center text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/30 dark:hover:bg-white/10 transition-colors"
            aria-label="Previous day"
          >
            <app-icon name="chevron-left" [size]="16"></app-icon>
          </button>
          <div class="px-3 h-10 rounded-xl border border-[#141C18]/18 dark:border-white/18 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] inline-flex items-center gap-1.5 text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] whitespace-nowrap">
            <app-icon name="calendar" [size]="14" customClass="text-[#346250] dark:text-[#67A88C]"></app-icon>
            <span>{{ activeDateHeading() }}</span>
          </div>
          <button
            type="button"
            (click)="store.shiftDate(1)"
            class="h-10 w-10 rounded-xl border border-[#141C18]/18 dark:border-white/18 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] inline-flex items-center justify-center text-[#141C18] dark:text-[#EFF3F1] hover:bg-white/30 dark:hover:bg-white/10 transition-colors"
            aria-label="Next day"
          >
            <app-icon name="chevron-right" [size]="16"></app-icon>
          </button>
        </div>
      </div>

      <!-- TOP KPI STRIP: BMI · Daily Calorie Expense · Net Balance · Resting BMR -->
      <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <!-- BMI -->
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#526059] dark:text-[#9AA8A1]">Current BMI</span>
              <span class="text-xs font-semibold" [class]="bmiToneClass()">
                {{ bmiMeta().label }}
              </span>
            </div>
            <div class="flex items-baseline gap-2">
              <span class="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
                {{ liveBmi() !== null ? liveBmi()!.toFixed(1) : '—' }}
              </span>
              @if (healthyRange(); as hr) {
                <span class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
                  Ideal {{ hr.minKg }}–{{ hr.maxKg }} kg
                </span>
              }
            </div>
            <!-- 4-zone BMI Spectrum Bar -->
            <div class="relative pt-1">
              <div class="h-2 w-full rounded-full overflow-hidden flex opacity-85">
                <div class="bg-sky-400/75" style="width: 19%"></div>
                <div class="bg-[#346250] dark:bg-[#67A88C]" style="width: 27%"></div>
                <div class="bg-amber-500/80" style="width: 21%"></div>
                <div class="bg-rose-500/80" style="width: 33%"></div>
              </div>
              @if (liveBmi() !== null) {
                <span
                  class="absolute top-0 w-3 h-3 rounded-full bg-[#141C18] dark:bg-white border-2 border-white dark:border-[#060908] -translate-x-1/2 shadow-xs"
                  [style.left.%]="bmiMeta().markerPct"
                ></span>
              }
            </div>
            <div class="flex justify-between text-[10px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
              <span>18.5</span>
              <span>25</span>
              <span>30</span>
            </div>
          </div>

          <!-- Daily Calorie Expense -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#526059] dark:text-[#9AA8A1]">Calorie Expense</span>
              <app-icon name="flame" [size]="15" customClass="text-amber-600 dark:text-amber-400"></app-icon>
            </div>
            <p class="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
              {{ burn().totalBurn.toLocaleString('en-IN') }}
              <span class="text-xs font-normal text-[#526059] dark:text-[#9AA8A1]">kcal</span>
            </p>
            <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
              Rest &amp; Sleep {{ burn().sleepBurn + burn().awakeRestBurn }} · Active {{ burn().stepsBurn + burn().exerciseBurn }}
            </p>
            @if (!burn().hasBodyStats) {
              <p class="text-[11px] text-[#B4690E] dark:text-[#E7A64B]">
                Save age, height &amp; weight for exact burn
              </p>
            }
          </div>

          <!-- Net Energy Balance (Intake vs Burn) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#526059] dark:text-[#9AA8A1]">Intake vs. Burn</span>
              <span class="text-xs font-semibold" [class]="netBalanceToneClass()">
                {{ netBalanceLabel() }}
              </span>
            </div>
            <p class="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
              {{ netBalanceDisplay() }}
              <span class="text-xs font-normal text-[#526059] dark:text-[#9AA8A1]">kcal</span>
            </p>
            <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
              Eaten {{ Math.round(store.selectedDateTotals().calories) }} · Burned {{ burn().totalBurn }}
            </p>
          </div>

          <!-- Resting BMR & TDEE -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#526059] dark:text-[#9AA8A1]">Resting BMR</span>
              <span class="text-[11px] capitalize text-[#346250] dark:text-[#67A88C] font-medium">
                {{ store.bodyProfile().exerciseType }} activity
              </span>
            </div>
            <p class="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
              {{ burn().bmr.toLocaleString('en-IN') }}
              <span class="text-xs font-normal text-[#526059] dark:text-[#9AA8A1]">kcal/day</span>
            </p>
            <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1]">
              Est. maintenance {{ burn().estimatedTdee.toLocaleString('en-IN') }} kcal
            </p>
          </div>
        </div>
      </section>

      <!-- MAIN 2-COLUMN WORKSPACE -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- LEFT COLUMN: Personal Profile, Height/Weight/BMI & Check-In History -->
        <div class="lg:col-span-6 space-y-6">
          <form
            (ngSubmit)="saveProfile()"
            class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-[#141C18]/10 dark:border-white/10">
              <div class="flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-xl bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#346250] dark:text-[#67A88C] flex items-center justify-center shrink-0">
                  <app-icon name="user" [size]="17"></app-icon>
                </span>
                <div>
                  <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    Personal Profile &amp; Body Stats
                  </h3>
                  <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                    Saved privately in your browser for BMI &amp; calorie burn math
                  </p>
                </div>
              </div>
            </div>

            <!-- Name + Age + Sex -->
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <label class="block space-y-1.5 sm:col-span-5">
                <span class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]">Name</span>
                <input
                  type="text"
                  name="bodyName"
                  [ngModel]="nameDraft()"
                  (ngModelChange)="nameDraft.set($event)"
                  placeholder="Your name"
                  class="w-full h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                />
              </label>

              <label class="block space-y-1.5 sm:col-span-3">
                <span class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]">Age (yrs)</span>
                <input
                  type="number"
                  min="10"
                  max="110"
                  name="bodyAge"
                  [ngModel]="ageDraft()"
                  (ngModelChange)="ageDraft.set(toNullableNum($event))"
                  placeholder="25"
                  class="w-full h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                />
              </label>

              <label class="block space-y-1.5 sm:col-span-4">
                <span class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]">Sex (for BMR)</span>
                <select
                  name="bodySex"
                  [ngModel]="sexDraft()"
                  (ngModelChange)="sexDraft.set($event)"
                  class="w-full h-11 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                >
                  <option value="unspecified" class="text-[#141C18] bg-white dark:text-[#EFF3F1] dark:bg-[#101412]">Balanced avg</option>
                  <option value="male" class="text-[#141C18] bg-white dark:text-[#EFF3F1] dark:bg-[#101412]">Male</option>
                  <option value="female" class="text-[#141C18] bg-white dark:text-[#EFF3F1] dark:bg-[#101412]">Female</option>
                </select>
              </label>
            </div>

            <!-- Height & Weight with unit switches -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Height -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]">Height</span>
                  <div class="flex items-center gap-1 p-0.5 rounded-lg bg-white/12 dark:bg-white/8 text-[11px]">
                    <button
                      type="button"
                      (click)="setHeightUnit('cm')"
                      class="px-2 py-0.5 rounded-md font-medium transition-colors"
                      [class]="heightUnit() === 'cm' ? 'bg-white/60 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1]' : 'text-[#526059] dark:text-[#9AA8A1]'"
                    >
                      cm
                    </button>
                    <button
                      type="button"
                      (click)="setHeightUnit('ft')"
                      class="px-2 py-0.5 rounded-md font-medium transition-colors"
                      [class]="heightUnit() === 'ft' ? 'bg-white/60 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1]' : 'text-[#526059] dark:text-[#9AA8A1]'"
                    >
                      ft/in
                    </button>
                  </div>
                </div>

                @if (heightUnit() === 'cm') {
                  <div class="relative">
                    <input
                      type="number"
                      min="80"
                      max="250"
                      step="0.5"
                      name="heightCm"
                      [ngModel]="heightCmDraft()"
                      (ngModelChange)="onHeightCmChange($event)"
                      placeholder="172"
                      class="w-full h-11 pl-3.5 pr-10 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                    />
                    <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#526059] dark:text-[#9AA8A1]">cm</span>
                  </div>
                } @else {
                  <div class="grid grid-cols-2 gap-2">
                    <div class="relative">
                      <input
                        type="number"
                        min="3"
                        max="8"
                        name="heightFt"
                        [ngModel]="heightFtDraft()"
                        (ngModelChange)="onFeetInchesChange($event, heightInDraft())"
                        placeholder="5"
                        class="w-full h-11 pl-3 pr-8 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                      />
                      <span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#526059] dark:text-[#9AA8A1]">ft</span>
                    </div>
                    <div class="relative">
                      <input
                        type="number"
                        min="0"
                        max="11"
                        step="0.5"
                        name="heightIn"
                        [ngModel]="heightInDraft()"
                        (ngModelChange)="onFeetInchesChange(heightFtDraft(), $event)"
                        placeholder="8"
                        class="w-full h-11 pl-3 pr-8 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                      />
                      <span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#526059] dark:text-[#9AA8A1]">in</span>
                    </div>
                  </div>
                }
              </div>

              <!-- Weight -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]">Weight</span>
                  <div class="flex items-center gap-1 p-0.5 rounded-lg bg-white/12 dark:bg-white/8 text-[11px]">
                    <button
                      type="button"
                      (click)="setWeightUnit('kg')"
                      class="px-2 py-0.5 rounded-md font-medium transition-colors"
                      [class]="weightUnit() === 'kg' ? 'bg-white/60 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1]' : 'text-[#526059] dark:text-[#9AA8A1]'"
                    >
                      kg
                    </button>
                    <button
                      type="button"
                      (click)="setWeightUnit('lbs')"
                      class="px-2 py-0.5 rounded-md font-medium transition-colors"
                      [class]="weightUnit() === 'lbs' ? 'bg-white/60 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1]' : 'text-[#526059] dark:text-[#9AA8A1]'"
                    >
                      lbs
                    </button>
                  </div>
                </div>

                <div class="relative">
                  <input
                    type="number"
                    min="20"
                    max="450"
                    step="0.1"
                    name="bodyWeight"
                    [ngModel]="displayWeightDraft()"
                    (ngModelChange)="onWeightInput($event)"
                    [placeholder]="weightUnit() === 'kg' ? '68.5' : '151'"
                    class="w-full h-11 pl-3.5 pr-10 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                  />
                  <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#526059] dark:text-[#9AA8A1]">
                    {{ weightUnit() }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Type of Exercise Selector: Light / Medium / Heavy -->
            <div class="space-y-2">
              <span class="block text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]">
                Typical Type of Exercise
              </span>
              <div class="grid grid-cols-3 gap-2.5">
                @for (opt of exerciseOptions; track opt.id) {
                  <button
                    type="button"
                    (click)="exerciseTypeDraft.set(opt.id)"
                    class="p-3 rounded-xl border text-left transition-colors"
                    [class]="
                      exerciseTypeDraft() === opt.id
                        ? 'border-[#346250] dark:border-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/18'
                        : 'border-[#141C18]/15 dark:border-white/15 bg-white/10 dark:bg-black/15 hover:border-[#346250]/50 dark:hover:border-[#67A88C]/50'
                    "
                  >
                    <p class="text-xs sm:text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ opt.label }}
                    </p>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1] mt-0.5 leading-snug">
                      {{ opt.desc }}
                    </p>
                  </button>
                }
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1]">
                @if (draftBmi() !== null) {
                  Preview BMI: <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ draftBmi()!.toFixed(1) }}</strong>
                  ({{ getBmiLabel(draftBmi()) }})
                } @else {
                  Enter height &amp; weight to calculate BMI
                }
              </p>

              <button
                type="submit"
                class="h-11 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <app-icon name="check" [size]="16"></app-icon>
                <span>Save Profile &amp; Log BMI</span>
              </button>
            </div>
          </form>

          <!-- Weight & BMI Check-In History -->
          <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-4">
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-[#141C18]/10 dark:border-white/10">
              <div>
                <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Weight &amp; BMI History
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  Logged check-ins stored locally on this device
                </p>
              </div>
              @if (weightDeltaLabel(); as delta) {
                <span class="font-mono tabular-nums text-xs font-medium text-[#346250] dark:text-[#67A88C]">
                  {{ delta }}
                </span>
              }
            </div>

            @if (store.sortedBodyCheckIns().length === 0) {
              <p class="text-xs text-[#526059] dark:text-[#9AA8A1] py-3">
                Save your height and weight above to start tracking your BMI history over time.
              </p>
            } @else {
              <div class="divide-y divide-[#141C18]/10 dark:divide-white/10 max-h-64 overflow-y-auto">
                @for (entry of store.sortedBodyCheckIns(); track entry.id) {
                  <div class="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div class="min-w-0">
                      <p class="font-medium text-[#141C18] dark:text-[#EFF3F1]">
                        {{ formatCheckInDate(entry.date) }}
                        <span class="font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1] font-normal ml-1">
                          ({{ entry.date }})
                        </span>
                      </p>
                      <p class="font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1] mt-0.5">
                        {{ entry.weightKg }} kg · {{ entry.heightCm }} cm ·
                        <strong class="text-[#141C18] dark:text-[#EFF3F1]">BMI {{ entry.bmi.toFixed(1) }}</strong>
                        ({{ getBmiLabel(entry.bmi) }})
                      </p>
                    </div>
                    <button
                      type="button"
                      (click)="store.deleteBodyCheckIn(entry.id)"
                      class="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#526059] dark:text-[#9AA8A1] hover:text-[#C43E3E] dark:hover:text-[#F07878] hover:bg-white/25 dark:hover:bg-white/10 shrink-0"
                      aria-label="Delete check-in"
                    >
                      <app-icon name="trash" [size]="14"></app-icon>
                    </button>
                  </div>
                }
              </div>
            }
          </section>
        </div>

        <!-- RIGHT COLUMN: Daily Calorie Expense Tracker (Sleep, Steps, Exercise) -->
        <div class="lg:col-span-6 space-y-6">
          <section class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5">
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-[#141C18]/10 dark:border-white/10">
              <div class="flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-xl bg-amber-500/12 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <app-icon name="flame" [size]="18"></app-icon>
                </span>
                <div>
                  <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    Daily Calorie Expense ({{ activeDateHeading() }})
                  </h3>
                  <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                    Track sleep, steps, and exercise to compute calories burned
                  </p>
                </div>
              </div>
            </div>

            <!-- 1. SLEEP TRACKER -->
            <div class="p-4 rounded-xl bg-white/10 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/12 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <app-icon name="moon" [size]="16" customClass="text-indigo-600 dark:text-indigo-400"></app-icon>
                  <span class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">Sleep</span>
                </div>
                <span class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1]">
                  ~{{ burn().sleepBurn }} kcal during sleep
                </span>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2.5">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    (click)="nudgeSleep(-0.5)"
                    class="h-10 px-3 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-white/10 font-mono text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    −0.5h
                  </button>
                  <div class="relative">
                    <input
                      type="number"
                      min="0"
                      max="20"
                      step="0.5"
                      [ngModel]="activity().sleepHours"
                      (ngModelChange)="updateSleep($event)"
                      class="w-24 h-10 pl-3 pr-8 rounded-lg bg-white/15 dark:bg-black/20 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                      aria-label="Sleep hours"
                    />
                    <span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#526059] dark:text-[#9AA8A1]">hrs</span>
                  </div>
                  <button
                    type="button"
                    (click)="nudgeSleep(0.5)"
                    class="h-10 px-3 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-white/10 font-mono text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    +0.5h
                  </button>
                </div>

                <div class="flex items-center gap-1.5">
                  @for (h of sleepPresets; track h) {
                    <button
                      type="button"
                      (click)="updateSleep(h)"
                      class="px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors"
                      [class]="
                        activity().sleepHours === h
                          ? 'border-[#346250] dark:border-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#141C18] dark:text-[#EFF3F1] font-semibold'
                          : 'border-[#141C18]/14 dark:border-white/14 text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                      "
                    >
                      {{ h }}h
                    </button>
                  }
                </div>
              </div>
            </div>

            <!-- 2. STEPS TRACKER -->
            <div class="p-4 rounded-xl bg-white/10 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/12 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <app-icon name="footprints" [size]="16" customClass="text-[#346250] dark:text-[#67A88C]"></app-icon>
                  <span class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">Daily Steps</span>
                </div>
                <span class="font-mono tabular-nums text-xs font-medium text-[#346250] dark:text-[#67A88C]">
                  +{{ burn().stepsBurn }} kcal burned
                </span>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2.5">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    (click)="nudgeSteps(-500)"
                    class="h-10 px-2.5 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-white/10 font-mono text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    −500
                  </button>
                  <input
                    type="number"
                    min="0"
                    max="100000"
                    step="100"
                    [ngModel]="activity().steps"
                    (ngModelChange)="updateSteps($event)"
                    class="w-28 h-10 px-3 rounded-lg bg-white/15 dark:bg-black/20 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                    aria-label="Daily steps"
                  />
                  <button
                    type="button"
                    (click)="nudgeSteps(500)"
                    class="h-10 px-2.5 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-white/10 font-mono text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    +500
                  </button>
                </div>

                <div class="flex flex-wrap items-center gap-1.5">
                  @for (s of stepPresets; track s.value) {
                    <button
                      type="button"
                      (click)="updateSteps(s.value)"
                      class="px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors"
                      [class]="
                        activity().steps === s.value
                          ? 'border-[#346250] dark:border-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#141C18] dark:text-[#EFF3F1] font-semibold'
                          : 'border-[#141C18]/14 dark:border-white/14 text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                      "
                    >
                      {{ s.label }}
                    </button>
                  }
                </div>
              </div>
            </div>

            <!-- 3. EXERCISE TRACKER -->
            <div class="p-4 rounded-xl bg-white/10 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/12 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <app-icon name="activity" [size]="16" customClass="text-amber-600 dark:text-amber-400"></app-icon>
                  <span class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">Exercise Session</span>
                </div>
                <span class="font-mono tabular-nums text-xs font-medium text-amber-700 dark:text-amber-300">
                  +{{ burn().exerciseBurn }} kcal burned
                </span>
              </div>

              <!-- Intensity Switcher (Light / Medium / Heavy) -->
              <div class="flex items-center gap-1 p-1 rounded-xl bg-white/12 dark:bg-white/8">
                @for (opt of exerciseOptions; track opt.id) {
                  <button
                    type="button"
                    (click)="updateExerciseIntensity(opt.id)"
                    class="flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors"
                    [class]="
                      activity().exerciseIntensity === opt.id
                        ? 'bg-white/60 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1] shadow-xs font-semibold'
                        : 'text-[#526059] dark:text-[#9AA8A1]'
                    "
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2.5">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    (click)="nudgeExercise(-10)"
                    class="h-10 px-2.5 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-white/10 font-mono text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    −10m
                  </button>
                  <div class="relative">
                    <input
                      type="number"
                      min="0"
                      max="480"
                      step="5"
                      [ngModel]="activity().exerciseMinutes"
                      (ngModelChange)="updateExerciseMinutes($event)"
                      class="w-24 h-10 pl-3 pr-9 rounded-lg bg-white/15 dark:bg-black/20 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                      aria-label="Exercise minutes"
                    />
                    <span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#526059] dark:text-[#9AA8A1]">min</span>
                  </div>
                  <button
                    type="button"
                    (click)="nudgeExercise(10)"
                    class="h-10 px-2.5 rounded-lg border border-[#141C18]/15 dark:border-white/15 bg-white/15 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-white/10 font-mono text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    +10m
                  </button>
                </div>

                <div class="flex items-center gap-1.5">
                  @for (m of exercisePresets; track m) {
                    <button
                      type="button"
                      (click)="updateExerciseMinutes(m)"
                      class="px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors"
                      [class]="
                        activity().exerciseMinutes === m
                          ? 'border-[#346250] dark:border-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#141C18] dark:text-[#EFF3F1] font-semibold'
                          : 'border-[#141C18]/14 dark:border-white/14 text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                      "
                    >
                      {{ m }}m
                    </button>
                  }
                </div>
              </div>

              <input
                type="text"
                [ngModel]="activity().exerciseNote || ''"
                (ngModelChange)="updateExerciseNote($event)"
                placeholder="Optional workout note (e.g., 30 min gym + morning walk)"
                class="w-full h-10 px-3 rounded-lg bg-white/12 dark:bg-black/15 border border-[#141C18]/15 dark:border-white/15 text-xs text-[#141C18] dark:text-[#EFF3F1] placeholder:text-[#526059] dark:placeholder:text-[#8E9E96] focus:outline-none focus:ring-2 focus:ring-[#346250]"
              />
            </div>

            <!-- Live Stacked Burn Breakdown -->
            <div class="pt-3 border-t border-[#141C18]/10 dark:border-white/10 space-y-3">
              <div class="flex items-baseline justify-between gap-2">
                <span class="text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Total Daily Calorie Expense
                </span>
                <span class="font-mono tabular-nums text-xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ burn().totalBurn.toLocaleString('en-IN') }} kcal
                </span>
              </div>

              <div class="h-2.5 w-full rounded-full bg-[#141C18]/10 dark:bg-white/12 overflow-hidden flex">
                <div
                  class="h-full bg-indigo-500/75 transition-all duration-300"
                  [style.width.%]="pctOfBurn(burn().sleepBurn)"
                  title="Sleep metabolism"
                ></div>
                <div
                  class="h-full bg-[#526059]/60 dark:bg-white/30 transition-all duration-300"
                  [style.width.%]="pctOfBurn(burn().awakeRestBurn)"
                  title="Awake resting metabolism"
                ></div>
                <div
                  class="h-full bg-[#346250] dark:bg-[#67A88C] transition-all duration-300"
                  [style.width.%]="pctOfBurn(burn().stepsBurn)"
                  title="Steps burn"
                ></div>
                <div
                  class="h-full bg-amber-500 transition-all duration-300"
                  [style.width.%]="pctOfBurn(burn().exerciseBurn)"
                  title="Exercise burn"
                ></div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                <span>Sleep: <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ burn().sleepBurn }}</strong></span>
                <span>Awake rest: <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ burn().awakeRestBurn }}</strong></span>
                <span>Steps: <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ burn().stepsBurn }}</strong></span>
                <span>Exercise: <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ burn().exerciseBurn }}</strong></span>
              </div>

              <button
                type="button"
                (click)="applyBurnAsCalorieTarget()"
                class="w-full h-10 px-4 rounded-xl border border-[#346250]/45 dark:border-[#67A88C]/45 bg-[#346250]/10 dark:bg-[#67A88C]/14 hover:bg-[#346250]/18 dark:hover:bg-[#67A88C]/22 text-xs font-semibold text-[#346250] dark:text-[#67A88C] transition-colors"
              >
                Use {{ burn().totalBurn.toLocaleString('en-IN') }} kcal as my Daily Calorie Target
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class BodyTrackerComponent {
  readonly store = inject(StoreService);
  readonly Math = Math;

  readonly exerciseOptions: ReadonlyArray<{ id: ExerciseLevel; label: string; desc: string }> = [
    { id: 'light', label: 'Light', desc: 'Walking, yoga, gentle movement' },
    { id: 'medium', label: 'Medium', desc: 'Gym, cycling, brisk walk' },
    { id: 'heavy', label: 'Heavy', desc: 'Running, HIIT, intense lifting' },
  ];

  readonly sleepPresets = [6, 7, 8, 9];
  readonly stepPresets = [
    { label: '3k', value: 3000 },
    { label: '6k', value: 6000 },
    { label: '8k', value: 8000 },
    { label: '10k', value: 10000 },
  ];
  readonly exercisePresets = [15, 30, 45, 60];

  readonly heightUnit = signal<'cm' | 'ft'>('cm');
  readonly weightUnit = signal<'kg' | 'lbs'>('kg');

  readonly nameDraft = signal('');
  readonly ageDraft = signal<number | null>(null);
  readonly sexDraft = signal<BiologicalSex>('unspecified');
  readonly heightCmDraft = signal<number | null>(null);
  readonly heightFtDraft = signal<number | null>(null);
  readonly heightInDraft = signal<number | null>(null);
  readonly weightKgDraft = signal<number | null>(null);
  readonly exerciseTypeDraft = signal<ExerciseLevel>('medium');

  readonly activeDateHeading = computed(() => formatDateLabel(this.store.selectedDate()));
  readonly activity = computed(() => this.store.selectedDateActivity());
  readonly burn = computed(() => this.store.selectedDateBurn());

  readonly liveBmi = computed(() => this.store.currentBmi());
  readonly draftBmi = computed(() => calculateBmi(this.weightKgDraft(), this.heightCmDraft()));
  readonly bmiMeta = computed(() => getBmiMeta(this.liveBmi()));
  readonly healthyRange = computed(() => getHealthyWeightRange(this.store.bodyProfile().heightCm));

  readonly displayWeightDraft = computed<number | null>(() => {
    const kg = this.weightKgDraft();
    if (kg === null) return null;
    if (this.weightUnit() === 'kg') return kg;
    return Math.round(kg * 2.20462 * 10) / 10;
  });

  readonly netBalance = computed(() =>
    Math.round(this.store.selectedDateTotals().calories - this.burn().totalBurn)
  );

  readonly netBalanceDisplay = computed(() => {
    const net = this.netBalance();
    return net > 0 ? `+${net.toLocaleString('en-IN')}` : net.toLocaleString('en-IN');
  });

  readonly netBalanceLabel = computed(() => {
    const net = this.netBalance();
    if (this.store.selectedDateMeals().length === 0) return 'No meals yet';
    if (net <= -100) return 'Deficit';
    if (net >= 150) return 'Surplus';
    return 'Balanced';
  });

  readonly weightDeltaLabel = computed<string | null>(() => {
    const list = this.store.sortedBodyCheckIns();
    if (list.length < 2) return null;
    const latest = list[0].weightKg;
    const oldest = list[list.length - 1].weightKg;
    const diff = Math.round((latest - oldest) * 10) / 10;
    if (diff === 0) return '0.0 kg change';
    return `${diff > 0 ? '+' : ''}${diff.toFixed(1)} kg overall`;
  });

  constructor() {
    effect(() => {
      const prof = this.store.profile();
      const body = this.store.bodyProfile();
      this.nameDraft.set(prof?.name || '');
      this.ageDraft.set(body.age);
      this.sexDraft.set(body.sex || 'unspecified');
      this.heightCmDraft.set(body.heightCm);
      this.syncFtInFromCm(body.heightCm);
      this.weightKgDraft.set(body.weightKg);
      this.exerciseTypeDraft.set(body.exerciseType || 'medium');
    });
  }

  toNullableNum(val: unknown): number | null {
    if (val === '' || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  setHeightUnit(unit: 'cm' | 'ft'): void {
    this.heightUnit.set(unit);
    this.syncFtInFromCm(this.heightCmDraft());
  }

  setWeightUnit(unit: 'kg' | 'lbs'): void {
    this.weightUnit.set(unit);
  }

  onHeightCmChange(val: unknown): void {
    const cm = this.toNullableNum(val);
    this.heightCmDraft.set(cm);
    this.syncFtInFromCm(cm);
  }

  onFeetInchesChange(ftVal: unknown, inVal: unknown): void {
    const ft = ftVal === '' || ftVal === null || ftVal === undefined ? null : Number(ftVal);
    const inches = inVal === '' || inVal === null || inVal === undefined ? 0 : Number(inVal);
    this.heightFtDraft.set(Number.isFinite(ft as number) ? ft : null);
    this.heightInDraft.set(Number.isFinite(inches) ? inches : 0);
    if (ft && ft > 0) {
      const totalInches = ft * 12 + Math.max(0, inches || 0);
      this.heightCmDraft.set(Math.round(totalInches * 2.54 * 10) / 10);
    } else {
      this.heightCmDraft.set(null);
    }
  }

  onWeightInput(val: unknown): void {
    const num = this.toNullableNum(val);
    if (num === null) {
      this.weightKgDraft.set(null);
      return;
    }
    if (this.weightUnit() === 'kg') {
      this.weightKgDraft.set(Math.round(num * 10) / 10);
    } else {
      this.weightKgDraft.set(Math.round((num / 2.20462) * 10) / 10);
    }
  }

  saveProfile(): void {
    this.store.saveBodyProfile(
      {
        name: this.nameDraft(),
        age: this.ageDraft(),
        sex: this.sexDraft(),
        heightCm: this.heightCmDraft(),
        weightKg: this.weightKgDraft(),
        exerciseType: this.exerciseTypeDraft(),
      },
      true
    );
  }

  updateSleep(val: unknown): void {
    const num = Number(val);
    this.store.updateSelectedDateActivity({
      sleepHours: Number.isFinite(num) ? Math.min(20, Math.max(0, Math.round(num * 2) / 2)) : 0,
    });
  }

  nudgeSleep(delta: number): void {
    this.updateSleep(this.activity().sleepHours + delta);
  }

  updateSteps(val: unknown): void {
    const num = Number(val);
    this.store.updateSelectedDateActivity({
      steps: Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0,
    });
  }

  nudgeSteps(delta: number): void {
    this.updateSteps(this.activity().steps + delta);
  }

  updateExerciseMinutes(val: unknown): void {
    const num = Number(val);
    this.store.updateSelectedDateActivity({
      exerciseMinutes: Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0,
    });
  }

  nudgeExercise(delta: number): void {
    this.updateExerciseMinutes(this.activity().exerciseMinutes + delta);
  }

  updateExerciseIntensity(level: ExerciseLevel): void {
    this.store.updateSelectedDateActivity({ exerciseIntensity: level });
  }

  updateExerciseNote(note: string): void {
    this.store.updateSelectedDateActivity({ exerciseNote: note });
  }

  applyBurnAsCalorieTarget(): void {
    const current = this.store.targets();
    this.store.updateTargets({
      ...current,
      calories: Math.max(1000, this.burn().totalBurn),
    });
  }

  pctOfBurn(part: number): number {
    const total = this.burn().totalBurn;
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.max(0, (part / total) * 100));
  }

  getBmiLabel(bmi: number | null): string {
    return getBmiMeta(bmi).label;
  }

  bmiToneClass(): string {
    const tone = this.bmiMeta().tone;
    if (tone === 'good') return 'text-[#2E7D5B] dark:text-[#67A88C]';
    if (tone === 'caution') return 'text-[#B4690E] dark:text-[#E7A64B]';
    if (tone === 'alert') return 'text-[#C43E3E] dark:text-[#F07878]';
    return 'text-[#526059] dark:text-[#9AA8A1]';
  }

  netBalanceToneClass(): string {
    const label = this.netBalanceLabel();
    if (label === 'Balanced') return 'text-[#2E7D5B] dark:text-[#67A88C]';
    if (label === 'Deficit') return 'text-sky-700 dark:text-sky-300';
    if (label === 'Surplus') return 'text-[#B4690E] dark:text-[#E7A64B]';
    return 'text-[#526059] dark:text-[#9AA8A1]';
  }

  formatCheckInDate(dateStr: string): string {
    return formatDateLabel(dateStr);
  }

  private syncFtInFromCm(cm: number | null): void {
    if (!cm || cm <= 0) {
      this.heightFtDraft.set(null);
      this.heightInDraft.set(null);
      return;
    }
    const totalInches = cm / 2.54;
    const ft = Math.floor(totalInches / 12);
    const inches = Math.round((totalInches - ft * 12) * 2) / 2;
    this.heightFtDraft.set(ft);
    this.heightInDraft.set(inches);
  }
}
