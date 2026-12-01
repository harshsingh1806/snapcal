export type NutrientKey =
  | 'calories'
  | 'protein'
  | 'iron'
  | 'calcium'
  | 'carbs'
  | 'fat'
  | 'fiber'
  | 'vitaminC'
  | 'potassium'
  | 'sodium';

export interface NutrientVector {
  calories: number; // kcal
  protein: number; // g
  iron: number; // mg
  calcium: number; // mg
  carbs: number; // g
  fat: number; // g
  fiber: number; // g
  vitaminC: number; // mg
  potassium: number; // mg
  sodium: number; // mg
}

export type UnitType =
  | 'g'
  | 'oz'
  | 'ml'
  | 'cup'
  | 'katori'
  | 'tbsp'
  | 'tsp'
  | 'glass'
  | 'small'
  | 'medium'
  | 'large'
  | 'piece'
  | 'plate';

export type UnitGroup = 'weight' | 'volume' | 'size';

export type MealType = 'morning' | 'afternoon' | 'evening' | 'night';

export type DailyWaterLog = Record<MealType, number>;

export const WATER_GLASS_ML = 250;

export const MEAL_SLOTS: ReadonlyArray<{
  id: MealType;
  label: string;
  subtitle: string;
  icon: 'sunrise' | 'sun' | 'sunset' | 'moon';
}> = [
  { id: 'morning', label: 'Morning', subtitle: 'Breakfast & early start', icon: 'sunrise' },
  { id: 'afternoon', label: 'Afternoon', subtitle: 'Lunch & midday fuel', icon: 'sun' },
  { id: 'evening', label: 'Evening', subtitle: 'Chai & light snacks', icon: 'sunset' },
  { id: 'night', label: 'Night', subtitle: 'Dinner & late bites', icon: 'moon' },
];

export function emptyWaterLog(): DailyWaterLog {
  return { morning: 0, afternoon: 0, evening: 0, night: 0 };
}

export function normalizeMealType(raw?: string): MealType {
  const val = (raw || '').toLowerCase().trim();
  if (val === 'morning' || val === 'breakfast') return 'morning';
  if (val === 'afternoon' || val === 'lunch') return 'afternoon';
  if (val === 'evening' || val === 'snack' || val === 'snacks') return 'evening';
  if (val === 'night' || val === 'dinner') return 'night';
  return guessCurrentMealType();
}

export type FoodSource = 'photo' | 'manual' | 'barcode' | 'label' | 'custom';

export type FoodCategory =
  | 'Roti & Breads'
  | 'Dal & Legumes'
  | 'Sabzi & Curries'
  | 'Rice & Biryani'
  | 'South Indian'
  | 'Snacks & Breakfast'
  | 'Dairy, Eggs & Non-Veg'
  | 'Sweets & Desserts'
  | 'Chai & Drinks'
  | 'Fruits & Basics'
  | 'Custom';

export interface QuickWeightPreset {
  label: string;
  grams: number;
}

export interface FoodItem {
  id: string;
  name: string;
  aliases: string[];
  category: FoodCategory;
  per100g: NutrientVector;
  defaultUnit: UnitType;
  defaultQty?: number;
  /** Gram weight equivalents per 1 unit for size/volume units */
  unitWeights: Partial<Record<UnitType, number>>;
  /** Optional density (g per ml) for volume conversions; defaults to 1.0 */
  density?: number;
  isCustom?: boolean;
}

export interface RecognizedPhotoFood {
  id: string;
  name: string;
  hindiAlias?: string;
  category?: string;
  matchedFoodId?: string;
  matchSource: 'database' | 'gemini';
  per100g: NutrientVector;
  weightGrams: number;
  weightUnit: 'g' | 'oz';
  estimatedGrams: number;
  quickWeights: QuickWeightPreset[];
  note?: string;
  expanded?: boolean;
}

export interface MealItem {
  id: string;
  foodId?: string;
  name: string;
  quantity: number;
  unit: UnitType;
  grams: number;
  per100g: NutrientVector;
  nutrients: NutrientVector;
  source: FoodSource;
}

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  title: string;
  createdAt: string;
  items: MealItem[];
  totals: NutrientVector;
  photoThumbnail?: string;
  notes?: string;
}

export type ExerciseLevel = 'light' | 'medium' | 'heavy';

export type BiologicalSex = 'male' | 'female' | 'unspecified';

export interface BodyProfile {
  age: number | null;
  sex: BiologicalSex;
  heightCm: number | null;
  weightKg: number | null;
  exerciseType: ExerciseLevel;
  updatedAt: string;
}

export interface BodyCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  heightCm: number;
  weightKg: number;
  bmi: number;
  createdAt: string;
}

export interface DailyActivityLog {
  sleepHours: number;
  steps: number;
  exerciseMinutes: number;
  exerciseIntensity: ExerciseLevel;
  exerciseNote?: string;
}

export interface DailyBurnBreakdown {
  hasBodyStats: boolean;
  bmr: number;
  sleepBurn: number;
  awakeRestBurn: number;
  stepsBurn: number;
  exerciseBurn: number;
  totalBurn: number;
  estimatedTdee: number;
}

export interface UserProfile {
  name: string;
  theme: 'light' | 'dark';
  onboardedAt: string;
  targets: NutrientVector;
  body?: BodyProfile;
}

export interface TargetPreset {
  id: string;
  name: string;
  subtitle: string;
  targets: NutrientVector;
}

export interface OfflineTip {
  id: string;
  severity: 'good' | 'info' | 'caution';
  statusLabel: string;
  nutrientFocus: string;
  title: string;
  body: string;
}

export interface DailyInsightResult {
  signatureHash: string;
  generatedAt: string;
  summary: string;
  highlights: string[];
  tips: Array<{
    title: string;
    body: string;
    nutrientFocus: string;
  }>;
}

export interface BarcodeProduct {
  found: boolean;
  barcode: string;
  productName?: string;
  brand?: string;
  servingSizeGrams?: number;
  servingLabel?: string;
  imageUrl?: string;
  per100g?: NutrientVector;
  hasIncompleteMicros?: boolean;
}

export interface LabelAnalysisResult {
  productName: string;
  brand?: string;
  servingSizeGrams: number;
  servingLabel: string;
  per100g: NutrientVector;
  notes?: string;
}

export const NUTRIENT_META: Record<
  NutrientKey,
  { label: string; unit: string; decimals: number; primary: boolean; upperLimit?: boolean }
> = {
  calories: { label: 'Calories', unit: 'kcal', decimals: 0, primary: true },
  protein: { label: 'Protein', unit: 'g', decimals: 1, primary: true },
  iron: { label: 'Iron', unit: 'mg', decimals: 1, primary: true },
  calcium: { label: 'Calcium', unit: 'mg', decimals: 0, primary: true },
  carbs: { label: 'Carbs', unit: 'g', decimals: 1, primary: false },
  fat: { label: 'Fat', unit: 'g', decimals: 1, primary: false },
  fiber: { label: 'Fiber', unit: 'g', decimals: 1, primary: false },
  vitaminC: { label: 'Vitamin C', unit: 'mg', decimals: 0, primary: false },
  potassium: { label: 'Potassium', unit: 'mg', decimals: 0, primary: false },
  sodium: { label: 'Sodium', unit: 'mg', decimals: 0, primary: false, upperLimit: true },
};

export const PRIMARY_NUTRIENTS: NutrientKey[] = ['calories', 'protein', 'iron', 'calcium'];
export const SECONDARY_NUTRIENTS: NutrientKey[] = ['carbs', 'fat', 'fiber', 'vitaminC', 'potassium', 'sodium'];
export const ALL_NUTRIENTS: NutrientKey[] = [...PRIMARY_NUTRIENTS, ...SECONDARY_NUTRIENTS];

export const UNIT_LABELS: Record<UnitType, string> = {
  g: 'g',
  oz: 'oz',
  ml: 'ml',
  cup: 'cup (240 ml)',
  katori: 'katori (150 ml)',
  tbsp: 'tbsp (15 ml)',
  tsp: 'tsp (5 ml)',
  glass: 'glass (250 ml)',
  small: 'small',
  medium: 'medium',
  large: 'large',
  piece: 'piece',
  plate: 'plate',
};

export const UNIT_GROUPS: Record<UnitGroup, UnitType[]> = {
  weight: ['g', 'oz'],
  volume: ['katori', 'cup', 'glass', 'ml', 'tbsp', 'tsp'],
  size: ['piece', 'small', 'medium', 'large', 'plate'],
};

export const TARGET_PRESETS: TargetPreset[] = [
  {
    id: 'balanced',
    name: 'Balanced Everyday',
    subtitle: '2,000 kcal · 65g protein · 18mg iron · 1,000mg calcium',
    targets: {
      calories: 2000,
      protein: 65,
      iron: 18,
      calcium: 1000,
      carbs: 260,
      fat: 65,
      fiber: 30,
      vitaminC: 80,
      potassium: 3500,
      sodium: 2300,
    },
  },
  {
    id: 'high-protein',
    name: 'Active & High Protein',
    subtitle: '2,250 kcal · 110g protein · 18mg iron · 1,000mg calcium',
    targets: {
      calories: 2250,
      protein: 110,
      iron: 18,
      calcium: 1000,
      carbs: 255,
      fat: 72,
      fiber: 34,
      vitaminC: 90,
      potassium: 3800,
      sodium: 2300,
    },
  },
  {
    id: 'light-deficit',
    name: 'Gentle Deficit',
    subtitle: '1,650 kcal · 75g protein · 18mg iron · 1,000mg calcium',
    targets: {
      calories: 1650,
      protein: 75,
      iron: 18,
      calcium: 1000,
      carbs: 190,
      fat: 55,
      fiber: 28,
      vitaminC: 80,
      potassium: 3200,
      sodium: 2000,
    },
  },
  {
    id: 'iron-calcium',
    name: 'Iron & Bone Focus',
    subtitle: '1,900 kcal · 70g protein · 24mg iron · 1,200mg calcium',
    targets: {
      calories: 1900,
      protein: 70,
      iron: 24,
      calcium: 1200,
      carbs: 245,
      fat: 62,
      fiber: 30,
      vitaminC: 95,
      potassium: 3500,
      sodium: 2100,
    },
  },
];

export function emptyNutrients(): NutrientVector {
  return {
    calories: 0,
    protein: 0,
    iron: 0,
    calcium: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    vitaminC: 0,
    potassium: 0,
    sodium: 0,
  };
}

export function roundNutrient(key: NutrientKey, value: number): number {
  const safe = Number.isFinite(value) && value > 0 ? value : 0;
  const decimals = NUTRIENT_META[key].decimals;
  const factor = Math.pow(10, decimals);
  return Math.round(safe * factor) / factor;
}

export function scaleNutrients(per100g: NutrientVector, grams: number): NutrientVector {
  const factor = Math.max(0, grams) / 100;
  return {
    calories: roundNutrient('calories', (per100g.calories || 0) * factor),
    protein: roundNutrient('protein', (per100g.protein || 0) * factor),
    iron: roundNutrient('iron', (per100g.iron || 0) * factor),
    calcium: roundNutrient('calcium', (per100g.calcium || 0) * factor),
    carbs: roundNutrient('carbs', (per100g.carbs || 0) * factor),
    fat: roundNutrient('fat', (per100g.fat || 0) * factor),
    fiber: roundNutrient('fiber', (per100g.fiber || 0) * factor),
    vitaminC: roundNutrient('vitaminC', (per100g.vitaminC || 0) * factor),
    potassium: roundNutrient('potassium', (per100g.potassium || 0) * factor),
    sodium: roundNutrient('sodium', (per100g.sodium || 0) * factor),
  };
}

export function sumNutrients(vectors: NutrientVector[]): NutrientVector {
  const acc = emptyNutrients();
  for (const v of vectors) {
    for (const k of ALL_NUTRIENTS) {
      acc[k] += v[k] || 0;
    }
  }
  for (const k of ALL_NUTRIENTS) {
    acc[k] = roundNutrient(k, acc[k]);
  }
  return acc;
}

export function computeGramsForUnit(food: FoodItem, quantity: number, unit: UnitType): number {
  const qty = Math.max(0, quantity);
  if (unit === 'g') return Math.round(qty * 10) / 10;
  if (unit === 'oz') return Math.round(qty * 28.3495 * 10) / 10;

  if (food.unitWeights && food.unitWeights[unit] !== undefined) {
    return Math.round(qty * (food.unitWeights[unit] as number) * 10) / 10;
  }

  const density = food.density ?? 1;
  const volumeMl: Partial<Record<UnitType, number>> = {
    ml: 1,
    tsp: 5,
    tbsp: 15,
    katori: 150,
    cup: 240,
    glass: 250,
  };
  if (volumeMl[unit] !== undefined) {
    return Math.round(qty * (volumeMl[unit] as number) * density * 10) / 10;
  }

  const fallbackMedium = food.unitWeights?.medium ?? food.unitWeights?.piece ?? food.unitWeights?.katori ?? 100;
  if (unit === 'small') return Math.round(qty * fallbackMedium * 0.72 * 10) / 10;
  if (unit === 'medium') return Math.round(qty * fallbackMedium * 10) / 10;
  if (unit === 'large') return Math.round(qty * fallbackMedium * 1.38 * 10) / 10;
  if (unit === 'piece') return Math.round(qty * fallbackMedium * 10) / 10;
  if (unit === 'plate') return Math.round(qty * Math.max(220, fallbackMedium * 1.8) * 10) / 10;

  return Math.round(qty * 100 * 10) / 10;
}

export function getTodayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatDateLabel(dateStr: string): string {
  const today = getTodayDateStr();
  if (dateStr === today) return 'Today';
  if (dateStr === shiftDateStr(today, -1)) return 'Yesterday';
  if (dateStr === shiftDateStr(today, 1)) return 'Tomorrow';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function getShortDayChip(dateStr: string): { weekday: string; dayNum: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
    dayNum: dt.getDate(),
  };
}

export function guessCurrentMealType(): MealType {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 16) return 'afternoon';
  if (hour >= 16 && hour < 20) return 'evening';
  return 'night';
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultBodyProfile(): BodyProfile {
  return {
    age: null,
    sex: 'unspecified',
    heightCm: null,
    weightKg: null,
    exerciseType: 'medium',
    updatedAt: '',
  };
}

export function defaultDailyActivity(intensity: ExerciseLevel = 'medium'): DailyActivityLog {
  return {
    sleepHours: 7.5,
    steps: 0,
    exerciseMinutes: 0,
    exerciseIntensity: intensity,
    exerciseNote: '',
  };
}

export function calculateBmi(weightKg: number | null, heightCm: number | null): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const hM = heightCm / 100;
  const raw = weightKg / (hM * hM);
  return Math.round(raw * 10) / 10;
}

export function getBmiMeta(bmi: number | null): {
  label: string;
  tone: 'neutral' | 'good' | 'caution' | 'alert';
  markerPct: number;
} {
  if (bmi === null) {
    return { label: 'Add height & weight', tone: 'neutral', markerPct: 0 };
  }
  const clamped = Math.min(38, Math.max(14, bmi));
  const markerPct = Math.round(((clamped - 14) / (38 - 14)) * 100);
  if (bmi < 18.5) return { label: 'Underweight', tone: 'caution', markerPct };
  if (bmi < 25) return { label: 'Healthy', tone: 'good', markerPct };
  if (bmi < 30) return { label: 'Overweight', tone: 'caution', markerPct };
  return { label: 'Obese', tone: 'alert', markerPct };
}

export function getHealthyWeightRange(heightCm: number | null): { minKg: number; maxKg: number } | null {
  if (!heightCm || heightCm < 80) return null;
  const hM = heightCm / 100;
  return {
    minKg: Math.round(18.5 * hM * hM * 10) / 10,
    maxKg: Math.round(24.9 * hM * hM * 10) / 10,
  };
}

export function calculateBmr(
  weightKg: number | null,
  heightCm: number | null,
  age: number | null,
  sex: BiologicalSex = 'unspecified'
): number {
  const w = weightKg && weightKg > 0 ? weightKg : 65;
  const h = heightCm && heightCm > 0 ? heightCm : 170;
  const a = age && age > 0 ? age : 26;
  const sexOffset = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  return Math.max(900, Math.round(10 * w + 6.25 * h - 5 * a + sexOffset));
}

export function calculateDailyBurn(
  body: BodyProfile | undefined,
  activity: DailyActivityLog
): DailyBurnBreakdown {
  const hasBodyStats = Boolean(body?.weightKg && body?.heightCm && body?.age);
  const weightKg = body?.weightKg && body.weightKg > 0 ? body.weightKg : 65;
  const bmr = calculateBmr(body?.weightKg ?? null, body?.heightCm ?? null, body?.age ?? null, body?.sex ?? 'unspecified');

  const sleepHours = Math.min(20, Math.max(0, Number(activity.sleepHours) || 0));
  const exerciseMinutes = Math.min(480, Math.max(0, Number(activity.exerciseMinutes) || 0));
  const steps = Math.min(100000, Math.max(0, Math.round(Number(activity.steps) || 0)));

  const bmrPerHour = bmr / 24;
  const exerciseHours = exerciseMinutes / 60;
  const awakeRestHours = Math.max(0, 24 - sleepHours - exerciseHours);

  // Sleeping metabolic rate (~0.92x BMR/hr) + awake seated/light routine (~1.12x BMR/hr)
  const sleepBurn = Math.round(sleepHours * bmrPerHour * 0.92);
  const awakeRestBurn = Math.round(awakeRestHours * bmrPerHour * 1.12);

  // Step burn scaled by body weight (~0.04 kcal/step at 70 kg)
  const stepsBurn = Math.round(steps * 0.04 * (weightKg / 70));

  // Net active MET burn by intensity (light: 3.0, medium: 5.5, heavy: 8.5)
  const intensity = activity.exerciseIntensity || body?.exerciseType || 'medium';
  const met = intensity === 'light' ? 3.0 : intensity === 'heavy' ? 8.5 : 5.5;
  const exerciseBurn = Math.round(((met * 3.5 * weightKg) / 200) * exerciseMinutes);

  const totalBurn = sleepBurn + awakeRestBurn + stepsBurn + exerciseBurn;

  const tdeeFactor =
    (body?.exerciseType ?? 'medium') === 'light'
      ? 1.375
      : (body?.exerciseType ?? 'medium') === 'heavy'
        ? 1.725
        : 1.55;
  const estimatedTdee = Math.round(bmr * tdeeFactor);

  return {
    hasBodyStats,
    bmr,
    sleepBurn,
    awakeRestBurn,
    stepsBurn,
    exerciseBurn,
    totalBurn,
    estimatedTdee,
  };
}
