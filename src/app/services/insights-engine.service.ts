import { Injectable } from '@angular/core';
import { MealEntry, NutrientVector, OfflineTip } from '../models/nutrition.models';

@Injectable({ providedIn: 'root' })
export class InsightsEngineService {
  generateOfflineTips(totals: NutrientVector, targets: NutrientVector, meals: MealEntry[]): OfflineTip[] {
    const tips: OfflineTip[] = [];

    if (meals.length === 0) {
      return [
        {
          id: 'empty-start',
          severity: 'info',
          statusLabel: 'Ready to track',
          nutrientFocus: 'Daily Start',
          title: 'Log your first meal to unlock live nutrient insights',
          body: 'Snap a photo of your dal, roti, or breakfast and enter the weight—or pick from 124 offline Indian foods to see real-time macro and micronutrient feedback.',
        },
      ];
    }

    const calPct = targets.calories > 0 ? (totals.calories / targets.calories) * 100 : 0;
    const proPct = targets.protein > 0 ? (totals.protein / targets.protein) * 100 : 0;
    const ironPct = targets.iron > 0 ? (totals.iron / targets.iron) * 100 : 0;
    const calcPct = targets.calcium > 0 ? (totals.calcium / targets.calcium) * 100 : 0;
    const vitCPct = targets.vitaminC > 0 ? (totals.vitaminC / targets.vitaminC) * 100 : 0;
    const fiberPct = targets.fiber > 0 ? (totals.fiber / targets.fiber) * 100 : 0;
    const sodPct = targets.sodium > 0 ? (totals.sodium / targets.sodium) * 100 : 0;
    const potPct = targets.potassium > 0 ? (totals.potassium / targets.potassium) * 100 : 0;

    // 1. Sodium alert (upper limit)
    if (sodPct >= 95) {
      tips.push({
        id: 'sodium-high',
        severity: 'caution',
        statusLabel: 'High sodium',
        nutrientFocus: 'Sodium',
        title: `Sodium is at ${Math.round(totals.sodium)} mg (${Math.round(sodPct)}% of limit)`,
        body: 'Balance the rest of your day with potassium-rich fresh fruit (banana, guava, or coconut water) and go light on pickles, papad, or packaged snacks.',
      });
    }

    // 2. Iron + Vitamin C synergy
    if (ironPct < 60) {
      const needVitC = vitCPct < 50;
      tips.push({
        id: 'iron-gap',
        severity: 'info',
        statusLabel: 'Iron gap',
        nutrientFocus: 'Iron & Vitamin C',
        title: `Iron is at ${totals.iron.toFixed(1)} / ${targets.iron} mg`,
        body: needVitC
          ? 'Add an iron-rich dish like dal palak, kala chana, bajra roti, or roasted chana—and squeeze fresh lemon or pair with guava to multiply plant iron absorption.'
          : 'You already have helpful Vitamin C today. Adding a katori of chana dal, dal palak, or roasted bhuna chana will lift your iron intake efficiently.',
      });
    } else if (ironPct >= 85) {
      tips.push({
        id: 'iron-strong',
        severity: 'good',
        statusLabel: 'Iron on track',
        nutrientFocus: 'Iron',
        title: `Strong iron intake (${totals.iron.toFixed(1)} mg)`,
        body: vitCPct < 45
          ? 'Tip: avoid drinking masala chai immediately after iron-rich meals, and add citrus or guava to maximize absorption.'
          : 'Great combination of iron and Vitamin C today for steady energy and absorption.',
      });
    }

    // 3. Protein balance
    if (proPct < 65 && calPct >= 40) {
      const gap = Math.max(1, Math.round(targets.protein - totals.protein));
      tips.push({
        id: 'protein-gap',
        severity: 'info',
        statusLabel: 'Protein gap',
        nutrientFocus: 'Protein',
        title: `${gap} g protein remaining to reach your daily target`,
        body: 'Easy Indian protein additions: 100g paneer bhurji (+13.6g), 1 katori soya curry (+24g), 2 boiled eggs (+12.6g), or a katori of moong dal + curd (+15g).',
      });
    } else if (proPct >= 90) {
      tips.push({
        id: 'protein-hit',
        severity: 'good',
        statusLabel: 'Target met',
        nutrientFocus: 'Protein',
        title: `Protein target well covered (${totals.protein.toFixed(1)} g)`,
        body: 'Solid protein distribution across your logged meals today.',
      });
    }

    // 4. Calcium check
    if (calcPct < 55 && calPct >= 45) {
      tips.push({
        id: 'calcium-gap',
        severity: 'info',
        statusLabel: 'Calcium low',
        nutrientFocus: 'Calcium',
        title: `Calcium is at ${Math.round(totals.calcium)} / ${Math.round(targets.calcium)} mg`,
        body: 'A katori of homemade dahi (+224 mg), a glass of toned milk (+300 mg), palak paneer, or ragi roti can quickly close the gap.',
      });
    }

    // 5. Fiber & Potassium
    if (fiberPct < 50 && calPct >= 50) {
      tips.push({
        id: 'fiber-low',
        severity: 'info',
        statusLabel: 'Fiber boost',
        nutrientFocus: 'Fiber',
        title: `Dietary fiber is at ${totals.fiber.toFixed(1)} / ${targets.fiber} g`,
        body: 'Swap white rice for whole wheat phulka, add a bowl of sprouts chaat or bhindi/lauki sabzi, or snack on guava or roasted chana.',
      });
    } else if (potPct < 45 && calPct >= 55) {
      tips.push({
        id: 'potassium-low',
        severity: 'info',
        statusLabel: 'Electrolytes',
        nutrientFocus: 'Potassium',
        title: `Potassium is at ${Math.round(totals.potassium)} mg`,
        body: 'Tender coconut water, a banana, papaya, or a katori of rajma/dal tadka will support healthy hydration and blood pressure balance.',
      });
    }

    // 6. Calorie pacing
    if (calPct > 112) {
      tips.push({
        id: 'cal-over',
        severity: 'caution',
        statusLabel: 'Over target',
        nutrientFocus: 'Calories',
        title: `${Math.round(totals.calories - targets.calories)} kcal above today's target`,
        body: 'Keep your next meal light and high-volume—such as plain moong dal, lauki sabzi, cucumber raita, or sprouted moong salad.',
      });
    } else if (calPct >= 85 && calPct <= 108 && tips.length < 3) {
      tips.push({
        id: 'cal-ideal',
        severity: 'good',
        statusLabel: 'Balanced day',
        nutrientFocus: 'Calories',
        title: `Calories right in your target window (${Math.round(calPct)}%)`,
        body: `You've logged ${Math.round(totals.calories)} kcal across ${meals.length} ${meals.length === 1 ? 'meal' : 'meals'} today.`,
      });
    }

    return tips.slice(0, 4);
  }
}
