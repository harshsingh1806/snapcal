import { Injectable, computed, effect, signal } from '@angular/core';
import {
  BiologicalSex,
  BodyCheckIn,
  BodyProfile,
  DailyActivityLog,
  DailyBurnBreakdown,
  DailyInsightResult,
  DailyWaterLog,
  ExerciseLevel,
  FoodItem,
  MEAL_SLOTS,
  MealEntry,
  MealType,
  NutrientKey,
  NutrientVector,
  TARGET_PRESETS,
  UserProfile,
  WATER_GLASS_ML,
  calculateBmi,
  calculateDailyBurn,
  defaultBodyProfile,
  defaultDailyActivity,
  emptyNutrients,
  emptyWaterLog,
  generateId,
  getTodayDateStr,
  guessCurrentMealType,
  normalizeMealType,
  roundNutrient,
  shiftDateStr,
  sumNutrients,
} from '../models/nutrition.models';
import { INDIAN_FOODS_DATABASE } from '../data/indian-foods.data';

const STORAGE_KEYS = {
  PROFILE: 'snapcal_v1_profile',
  MEALS: 'snapcal_v1_meals',
  CUSTOM_FOODS: 'snapcal_v1_custom_foods',
  INSIGHTS: 'snapcal_v1_insights',
  WATER: 'snapcal_v1_water',
  BODY_LOGS: 'snapcal_v1_body_logs',
  ACTIVITY: 'snapcal_v1_activity',
};

export interface ToastMessage {
  id: number;
  text: string;
  undoMeal?: MealEntry;
}

export interface DaySummaryPoint {
  date: string;
  totals: NutrientVector;
  mealCount: number;
  caloriePct: number;
  proteinPct: number;
  ironPct: number;
  calciumPct: number;
}

export interface SlotBreakdown {
  id: MealType;
  label: string;
  subtitle: string;
  icon: 'sunrise' | 'sun' | 'sunset' | 'moon';
  meals: MealEntry[];
  totals: NutrientVector;
  waterGlasses: number;
  waterMl: number;
}

@Injectable({ providedIn: 'root' })
export class StoreService {
  readonly profile = signal<UserProfile | null>(this.loadJson<UserProfile | null>(STORAGE_KEYS.PROFILE, null));
  readonly meals = signal<MealEntry[]>(
    this.loadJson<MealEntry[]>(STORAGE_KEYS.MEALS, []).map((m) => ({
      ...m,
      mealType: normalizeMealType(m.mealType),
    }))
  );
  readonly customFoods = signal<FoodItem[]>(this.loadJson<FoodItem[]>(STORAGE_KEYS.CUSTOM_FOODS, []));
  readonly insightCache = signal<Record<string, DailyInsightResult>>(
    this.loadJson<Record<string, DailyInsightResult>>(STORAGE_KEYS.INSIGHTS, {})
  );
  readonly waterLogs = signal<Record<string, DailyWaterLog>>(
    this.loadJson<Record<string, DailyWaterLog>>(STORAGE_KEYS.WATER, {})
  );
  readonly bodyCheckIns = signal<BodyCheckIn[]>(
    this.loadJson<BodyCheckIn[]>(STORAGE_KEYS.BODY_LOGS, [])
  );
  readonly activityLogs = signal<Record<string, DailyActivityLog>>(
    this.loadJson<Record<string, DailyActivityLog>>(STORAGE_KEYS.ACTIVITY, {})
  );

  readonly selectedDate = signal<string>(getTodayDateStr());
  readonly preferredLogSlot = signal<MealType>(guessCurrentMealType());
  readonly toast = signal<ToastMessage | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  readonly isOnboarded = computed(() => Boolean(this.profile()?.name?.trim()));
  readonly theme = computed<'light' | 'dark'>(() => this.profile()?.theme ?? 'light');
  readonly targets = computed<NutrientVector>(
    () => this.profile()?.targets ?? { ...TARGET_PRESETS[0].targets }
  );
  readonly bodyProfile = computed<BodyProfile>(() => ({
    ...defaultBodyProfile(),
    ...(this.profile()?.body ?? {}),
  }));
  readonly currentBmi = computed<number | null>(() =>
    calculateBmi(this.bodyProfile().weightKg, this.bodyProfile().heightCm)
  );

  readonly allFoods = computed<FoodItem[]>(() => [
    ...this.customFoods().map((f) => ({ ...f, isCustom: true })),
    ...INDIAN_FOODS_DATABASE,
  ]);

  readonly selectedDateMeals = computed<MealEntry[]>(() => {
    const date = this.selectedDate();
    return this.meals()
      .filter((m) => m.date === date)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  });

  readonly selectedDateTotals = computed<NutrientVector>(() => {
    const list = this.selectedDateMeals();
    if (list.length === 0) return emptyNutrients();
    return sumNutrients(list.map((m) => m.totals));
  });

  readonly selectedDateWater = computed<DailyWaterLog>(() => {
    const raw = this.waterLogs()[this.selectedDate()];
    return {
      morning: Math.max(0, Number(raw?.morning) || 0),
      afternoon: Math.max(0, Number(raw?.afternoon) || 0),
      evening: Math.max(0, Number(raw?.evening) || 0),
      night: Math.max(0, Number(raw?.night) || 0),
    };
  });

  readonly selectedDateTotalWater = computed<number>(() => {
    const w = this.selectedDateWater();
    return w.morning + w.afternoon + w.evening + w.night;
  });

  readonly selectedDateWaterMl = computed<number>(() => this.selectedDateTotalWater() * WATER_GLASS_ML);

  readonly selectedDateSlotBreakdown = computed<SlotBreakdown[]>(() => {
    const dayMeals = this.selectedDateMeals();
    const water = this.selectedDateWater();
    return MEAL_SLOTS.map((slot) => {
      const slotMeals = dayMeals.filter((m) => normalizeMealType(m.mealType) === slot.id);
      const totals = slotMeals.length > 0 ? sumNutrients(slotMeals.map((m) => m.totals)) : emptyNutrients();
      const glasses = water[slot.id] || 0;
      return {
        id: slot.id,
        label: slot.label,
        subtitle: slot.subtitle,
        icon: slot.icon,
        meals: slotMeals,
        totals,
        waterGlasses: glasses,
        waterMl: glasses * WATER_GLASS_ML,
      };
    });
  });

  readonly selectedDateActivity = computed<DailyActivityLog>(() => {
    const raw = this.activityLogs()[this.selectedDate()];
    const fallbackIntensity = this.bodyProfile().exerciseType || 'medium';
    if (!raw) {
      return defaultDailyActivity(fallbackIntensity);
    }
    return {
      sleepHours: Math.min(20, Math.max(0, Number(raw.sleepHours) || 0)),
      steps: Math.min(100000, Math.max(0, Math.round(Number(raw.steps) || 0))),
      exerciseMinutes: Math.min(480, Math.max(0, Math.round(Number(raw.exerciseMinutes) || 0))),
      exerciseIntensity: raw.exerciseIntensity || fallbackIntensity,
      exerciseNote: raw.exerciseNote || '',
    };
  });

  readonly selectedDateBurn = computed<DailyBurnBreakdown>(() =>
    calculateDailyBurn(this.bodyProfile(), this.selectedDateActivity())
  );

  readonly sortedBodyCheckIns = computed<BodyCheckIn[]>(() =>
    [...this.bodyCheckIns()].sort(
      (a, b) => b.date.localeCompare(a.date) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  );

  readonly selectedDateSignature = computed<string>(() => {
    const list = this.selectedDateMeals();
    const t = this.targets();
    return `${this.selectedDate()}|${list.length}|${list.map((m) => `${m.id}:${m.totals.calories}`).join(',')}|${t.calories}:${t.protein}:${t.iron}:${t.calcium}`;
  });

  readonly sevenDaySummary = computed<DaySummaryPoint[]>(() => {
    const endDate = this.selectedDate();
    const targets = this.targets();
    const allMeals = this.meals();
    const points: DaySummaryPoint[] = [];

    for (let i = -6; i <= 0; i++) {
      const date = shiftDateStr(endDate, i);
      const dayMeals = allMeals.filter((m) => m.date === date);
      const totals = dayMeals.length > 0 ? sumNutrients(dayMeals.map((m) => m.totals)) : emptyNutrients();
      points.push({
        date,
        totals,
        mealCount: dayMeals.length,
        caloriePct: targets.calories > 0 ? Math.round((totals.calories / targets.calories) * 100) : 0,
        proteinPct: targets.protein > 0 ? Math.round((totals.protein / targets.protein) * 100) : 0,
        ironPct: targets.iron > 0 ? Math.round((totals.iron / targets.iron) * 100) : 0,
        calciumPct: targets.calcium > 0 ? Math.round((totals.calcium / targets.calcium) * 100) : 0,
      });
    }
    return points;
  });

  readonly sevenDayAverages = computed<NutrientVector>(() => {
    const loggedDays = this.sevenDaySummary().filter((d) => d.mealCount > 0);
    if (loggedDays.length === 0) return emptyNutrients();
    const summed = sumNutrients(loggedDays.map((d) => d.totals));
    const keys: NutrientKey[] = [
      'calories',
      'protein',
      'iron',
      'calcium',
      'carbs',
      'fat',
      'fiber',
      'vitaminC',
      'potassium',
      'sodium',
    ];
    const avg = emptyNutrients();
    for (const k of keys) {
      avg[k] = roundNutrient(k, summed[k] / loggedDays.length);
    }
    return avg;
  });

  constructor() {
    effect(() => {
      const prof = this.profile();
      const isDark = prof?.theme === 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', isDark);
      }
      if (prof) {
        this.saveJson(STORAGE_KEYS.PROFILE, prof);
      }
    });

    effect(() => {
      this.saveJson(STORAGE_KEYS.MEALS, this.meals());
    });

    effect(() => {
      this.saveJson(STORAGE_KEYS.CUSTOM_FOODS, this.customFoods());
    });

    effect(() => {
      this.saveJson(STORAGE_KEYS.INSIGHTS, this.insightCache());
    });

    effect(() => {
      this.saveJson(STORAGE_KEYS.WATER, this.waterLogs());
    });

    effect(() => {
      this.saveJson(STORAGE_KEYS.BODY_LOGS, this.bodyCheckIns());
    });

    effect(() => {
      this.saveJson(STORAGE_KEYS.ACTIVITY, this.activityLogs());
    });
  }

  completeOnboarding(name: string, targets?: NutrientVector): void {
    const cleanName = name.trim();
    if (!cleanName) return;
    const existingTheme =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
        ? 'dark'
        : 'light';
    this.profile.set({
      name: cleanName,
      theme: existingTheme,
      onboardedAt: new Date().toISOString(),
      targets: targets ? { ...targets } : { ...TARGET_PRESETS[0].targets },
    });
    this.showToast(`Welcome to SnapCal, ${cleanName}`);
  }

  updateName(name: string): void {
    const clean = name.trim();
    const current = this.profile();
    if (!clean || !current) return;
    this.profile.set({ ...current, name: clean });
    this.showToast('Profile name updated');
  }

  toggleTheme(): void {
    const current = this.profile();
    if (!current) {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark');
      }
      return;
    }
    const nextTheme = current.theme === 'dark' ? 'light' : 'dark';
    this.profile.set({ ...current, theme: nextTheme });
  }

  updateTargets(nextTargets: NutrientVector): void {
    const current = this.profile();
    if (!current) return;
    this.profile.set({
      ...current,
      targets: { ...nextTargets },
    });
    this.showToast('Daily nutrition targets updated');
  }

  saveBodyProfile(
    data: {
      name?: string;
      age: number | null;
      sex: BiologicalSex;
      heightCm: number | null;
      weightKg: number | null;
      exerciseType: ExerciseLevel;
    },
    recordCheckIn = true
  ): void {
    const current = this.profile();
    if (!current) return;

    const cleanName = data.name?.trim() || current.name;
    const heightCm = data.heightCm && data.heightCm > 0 ? Math.round(data.heightCm * 10) / 10 : null;
    const weightKg = data.weightKg && data.weightKg > 0 ? Math.round(data.weightKg * 10) / 10 : null;
    const age = data.age && data.age > 0 ? Math.round(data.age) : null;
    const nowIso = new Date().toISOString();

    this.profile.set({
      ...current,
      name: cleanName,
      body: {
        age,
        sex: data.sex || 'unspecified',
        heightCm,
        weightKg,
        exerciseType: data.exerciseType || 'medium',
        updatedAt: nowIso,
      },
    });

    if (recordCheckIn && heightCm && weightKg) {
      const bmi = calculateBmi(weightKg, heightCm);
      if (bmi !== null) {
        const date = this.selectedDate();
        this.bodyCheckIns.update((list) => {
          const filtered = list.filter((c) => c.date !== date);
          return [
            {
              id: generateId('bmi'),
              date,
              heightCm,
              weightKg,
              bmi,
              createdAt: nowIso,
            },
            ...filtered,
          ];
        });
      }
    }

    this.showToast('Body profile & BMI saved locally');
  }

  deleteBodyCheckIn(id: string): void {
    this.bodyCheckIns.update((list) => list.filter((c) => c.id !== id));
    this.showToast('Check-in removed');
  }

  updateSelectedDateActivity(patch: Partial<DailyActivityLog>): void {
    const date = this.selectedDate();
    const fallbackIntensity = this.bodyProfile().exerciseType || 'medium';
    this.activityLogs.update((logs) => {
      const current = logs[date] ?? defaultDailyActivity(fallbackIntensity);
      return {
        ...logs,
        [date]: {
          ...current,
          ...patch,
          sleepHours: Math.min(20, Math.max(0, Number(patch.sleepHours ?? current.sleepHours) || 0)),
          steps: Math.min(100000, Math.max(0, Math.round(Number(patch.steps ?? current.steps) || 0))),
          exerciseMinutes: Math.min(
            480,
            Math.max(0, Math.round(Number(patch.exerciseMinutes ?? current.exerciseMinutes) || 0))
          ),
          exerciseIntensity: patch.exerciseIntensity ?? current.exerciseIntensity ?? fallbackIntensity,
        },
      };
    });
  }

  setDate(dateStr: string): void {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      this.selectedDate.set(dateStr);
    }
  }

  shiftDate(deltaDays: number): void {
    this.selectedDate.set(shiftDateStr(this.selectedDate(), deltaDays));
  }

  jumpToToday(): void {
    this.selectedDate.set(getTodayDateStr());
  }

  addMeal(entry: MealEntry): void {
    const normalized: MealEntry = {
      ...entry,
      mealType: normalizeMealType(entry.mealType),
    };
    this.meals.update((list) => [normalized, ...list]);
    this.showToast(`Logged ${normalized.title} (${Math.round(normalized.totals.calories)} kcal)`);
  }

  adjustWater(slot: MealType, delta: number): void {
    const date = this.selectedDate();
    this.waterLogs.update((logs) => {
      const current = logs[date] ? { ...emptyWaterLog(), ...logs[date] } : emptyWaterLog();
      const nextCount = Math.min(20, Math.max(0, (Number(current[slot]) || 0) + delta));
      return {
        ...logs,
        [date]: {
          ...current,
          [slot]: nextCount,
        },
      };
    });
  }

  setWater(slot: MealType, glasses: number): void {
    const date = this.selectedDate();
    const safe = Math.min(20, Math.max(0, Math.round(Number(glasses) || 0)));
    this.waterLogs.update((logs) => {
      const current = logs[date] ? { ...emptyWaterLog(), ...logs[date] } : emptyWaterLog();
      return {
        ...logs,
        [date]: {
          ...current,
          [slot]: safe,
        },
      };
    });
  }

  deleteMeal(mealId: string): void {
    const target = this.meals().find((m) => m.id === mealId);
    if (!target) return;
    this.meals.update((list) => list.filter((m) => m.id !== mealId));
    this.showToast(`Removed ${target.title}`, target);
  }

  restoreMeal(entry: MealEntry): void {
    this.meals.update((list) => [entry, ...list]);
    this.dismissToast();
  }

  addCustomFood(food: FoodItem): void {
    const custom: FoodItem = { ...food, isCustom: true, category: food.category || 'Custom' };
    this.customFoods.update((list) => [custom, ...list]);
    this.showToast(`Saved "${custom.name}" to your custom foods`);
  }

  deleteCustomFood(id: string): void {
    this.customFoods.update((list) => list.filter((f) => f.id !== id));
    this.showToast('Custom food deleted');
  }

  saveDailyInsight(date: string, result: DailyInsightResult): void {
    this.insightCache.update((cache) => ({
      ...cache,
      [date]: result,
    }));
  }

  exportBackupJson(): string {
    return JSON.stringify(
      {
        version: 3,
        exportedAt: new Date().toISOString(),
        profile: this.profile(),
        meals: this.meals(),
        customFoods: this.customFoods(),
        waterLogs: this.waterLogs(),
        bodyCheckIns: this.bodyCheckIns(),
        activityLogs: this.activityLogs(),
      },
      null,
      2
    );
  }

  importBackupJson(rawText: string): { ok: boolean; error?: string } {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid backup JSON file.' };
      }
      if (parsed.profile && typeof parsed.profile.name === 'string') {
        this.profile.set(parsed.profile);
      }
      if (Array.isArray(parsed.meals)) {
        this.meals.set(
          parsed.meals.map((m: MealEntry) => ({
            ...m,
            mealType: normalizeMealType(m.mealType),
          }))
        );
      }
      if (Array.isArray(parsed.customFoods)) {
        this.customFoods.set(parsed.customFoods);
      }
      if (parsed.waterLogs && typeof parsed.waterLogs === 'object') {
        this.waterLogs.set(parsed.waterLogs);
      }
      if (Array.isArray(parsed.bodyCheckIns)) {
        this.bodyCheckIns.set(parsed.bodyCheckIns);
      }
      if (parsed.activityLogs && typeof parsed.activityLogs === 'object') {
        this.activityLogs.set(parsed.activityLogs);
      }
      this.showToast('Backup restored locally');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not read backup file. Make sure it is a valid SnapCal JSON export.' };
    }
  }

  resetAllData(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.PROFILE);
      localStorage.removeItem(STORAGE_KEYS.MEALS);
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_FOODS);
      localStorage.removeItem(STORAGE_KEYS.INSIGHTS);
      localStorage.removeItem(STORAGE_KEYS.WATER);
      localStorage.removeItem(STORAGE_KEYS.BODY_LOGS);
      localStorage.removeItem(STORAGE_KEYS.ACTIVITY);
    } catch {
      // Ignore storage errors
    }
    this.meals.set([]);
    this.customFoods.set([]);
    this.insightCache.set({});
    this.waterLogs.set({});
    this.bodyCheckIns.set([]);
    this.activityLogs.set({});
    this.profile.set(null);
    this.selectedDate.set(getTodayDateStr());
  }

  showToast(text: string, undoMeal?: MealEntry): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set({ id: Date.now(), text, undoMeal });
    this.toastTimer = setTimeout(() => {
      this.toast.set(null);
    }, undoMeal ? 5500 : 3200);
  }

  dismissToast(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  private loadJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private saveJson(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Handle quota errors gracefully
    }
  }
}
