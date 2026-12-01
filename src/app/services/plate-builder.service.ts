import { Injectable, computed, signal } from '@angular/core';
import {
  MealItem,
  NutrientVector,
  emptyNutrients,
  scaleNutrients,
  sumNutrients,
} from '../models/nutrition.models';

@Injectable({ providedIn: 'root' })
export class PlateBuilderService {
  readonly items = signal<MealItem[]>([]);

  readonly itemCount = computed(() => this.items().length);

  readonly totals = computed<NutrientVector>(() => {
    const list = this.items();
    if (list.length === 0) return emptyNutrients();
    return sumNutrients(list.map((i) => i.nutrients));
  });

  addItem(item: MealItem): void {
    this.items.update((list) => [...list, item]);
  }

  updateItemGrams(itemId: string, grams: number): void {
    const safeGrams = Math.max(1, Math.round(grams * 10) / 10);
    this.items.update((list) =>
      list.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          unit: 'g',
          quantity: safeGrams,
          grams: safeGrams,
          nutrients: scaleNutrients(item.per100g, safeGrams),
        };
      })
    );
  }

  removeItem(itemId: string): void {
    this.items.update((list) => list.filter((i) => i.id !== itemId));
  }

  clear(): void {
    this.items.set([]);
  }
}
