import { Component, EventEmitter, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { PlateBuilderService } from '../services/plate-builder.service';
import { FOOD_CATEGORIES } from '../data/indian-foods.data';
import {
  FoodCategory,
  FoodItem,
  MealEntry,
  MealItem,
  MealType,
  NUTRIENT_META,
  NutrientVector,
  SECONDARY_NUTRIENTS,
  UNIT_GROUPS,
  UNIT_LABELS,
  UnitGroup,
  UnitType,
  computeGramsForUnit,
  generateId,
  guessCurrentMealType,
  scaleNutrients,
  sumNutrients,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-manual-entry',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 class="font-display text-2xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
            Offline Indian Foods &amp; Plate Builder
          </h2>
          <p class="text-sm text-[#526059] dark:text-[#9AA8A1] mt-1">
            {{ store.allFoods().length }} built-in &amp; custom foods available 100% offline. Scale by weight, katori, glass, or size.
          </p>
        </div>
        <button
          type="button"
          (click)="openCustomModal()"
          class="self-start sm:self-auto min-h-[42px] px-4 rounded-xl border border-[#346250] dark:border-[#67A88C] text-[#346250] dark:text-[#67A88C] hover:bg-[#EBF3EF] dark:hover:bg-[#1C2E26] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <app-icon name="plus" [size]="15"></app-icon>
          <span>Create Custom Food</span>
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- LEFT COLUMN: Searchable Database & Portion Scaler -->
        <div class="lg:col-span-7 space-y-4">
          <!-- Search & Category Filters -->
          <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-4 sm:p-5 space-y-4">
            <div class="relative">
              <app-icon
                name="search"
                [size]="17"
                customClass="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#526059] dark:text-[#9AA8A1]"
              ></app-icon>
              <input
                type="text"
                [ngModel]="searchQuery()"
                (ngModelChange)="searchQuery.set($event)"
                placeholder="Search roti, dal, paneer, idli, dosa, poha, chai, dahi..."
                class="w-full h-11 pl-10 pr-9 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 text-sm text-[#141C18] dark:text-[#EFF3F1] placeholder:text-[#526059] dark:placeholder:text-[#8E9E96] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                aria-label="Search offline Indian food database"
              />
              @if (searchQuery()) {
                <button
                  type="button"
                  (click)="searchQuery.set('')"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#526059] hover:text-[#141C18] dark:text-[#9AA8A1]"
                  aria-label="Clear search"
                >
                  <app-icon name="x" [size]="15"></app-icon>
                </button>
              }
            </div>

            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5" role="tablist" aria-label="Food categories">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="selectedCategory() === 'All'"
                (click)="selectedCategory.set('All')"
                class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                [class]="
                  selectedCategory() === 'All'
                    ? 'bg-[#346250] dark:bg-[#67A88C] text-white dark:text-[#0E1512]'
                    : 'bg-white/12 dark:bg-white/8 text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                "
              >
                All ({{ store.allFoods().length }})
              </button>
              @for (cat of categories; track cat) {
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="selectedCategory() === cat"
                  (click)="selectedCategory.set(cat)"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  [class]="
                    selectedCategory() === cat
                      ? 'bg-[#346250] dark:bg-[#67A88C] text-white dark:text-[#0E1512]'
                      : 'bg-white/12 dark:bg-white/8 text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                  "
                >
                  {{ cat }}
                </button>
              }
            </div>
          </div>

          <!-- Selected Food Portion Scaler Panel -->
          @if (selectedFood(); as food) {
            <div class="bg-white/22 dark:bg-[#060908]/30 backdrop-blur-[2px] border-2 border-[#346250] dark:border-[#67A88C] rounded-2xl p-5 space-y-5">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="text-xs text-[#346250] dark:text-[#67A88C] font-medium">
                    {{ food.category }}
                    @if (food.isCustom) {
                      <span aria-hidden="true"> · </span>Custom Food
                    }
                  </p>
                  <h3 class="font-display text-lg font-bold text-[#141C18] dark:text-[#EFF3F1] mt-0.5">
                    {{ food.name }}
                  </h3>
                </div>
                <button
                  type="button"
                  (click)="selectedFood.set(null)"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#526059] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622]"
                  aria-label="Close food scaler"
                >
                  <app-icon name="x" [size]="18"></app-icon>
                </button>
              </div>

              <!-- Unit Group Selector: Weight / Volume / Size -->
              <div class="space-y-3">
                <div class="flex items-center gap-1 p-1 rounded-xl bg-white/12 dark:bg-white/8 w-fit">
                  @for (grp of unitGroupList; track grp.id) {
                    <button
                      type="button"
                      (click)="selectUnitGroup(grp.id)"
                      class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
                      [class]="
                        activeUnitGroup() === grp.id
                          ? 'bg-white dark:bg-[#1E2622] text-[#141C18] dark:text-[#EFF3F1] shadow-xs'
                          : 'text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]'
                      "
                    >
                      {{ grp.label }}
                    </button>
                  }
                </div>

                <!-- Quantity & Specific Unit Controls -->
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div class="sm:col-span-5 space-y-1">
                    <label for="manual-qty" class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
                      Quantity
                    </label>
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        (click)="stepQty(-1)"
                        class="h-11 w-11 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] flex items-center justify-center text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] shrink-0"
                        aria-label="Decrease quantity"
                      >
                        <app-icon name="minus" [size]="15"></app-icon>
                      </button>
                      <input
                        id="manual-qty"
                        type="number"
                        min="0.25"
                        step="any"
                        [ngModel]="quantity()"
                        (ngModelChange)="onQtyChange($event)"
                        class="w-full h-11 px-3 rounded-xl bg-white/15 dark:bg-black/20 border border-[#141C18]/18 dark:border-white/18 font-mono tabular-nums text-center text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                      />
                      <button
                        type="button"
                        (click)="stepQty(1)"
                        class="h-11 w-11 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] flex items-center justify-center text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] shrink-0"
                        aria-label="Increase quantity"
                      >
                        <app-icon name="plus" [size]="15"></app-icon>
                      </button>
                    </div>
                  </div>

                  <div class="sm:col-span-7 space-y-1">
                    <label for="manual-unit" class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
                      Unit (equals <span class="font-mono tabular-nums text-[#141C18] dark:text-[#EFF3F1]">{{ computedGrams() }} g</span>)
                    </label>
                    <select
                      id="manual-unit"
                      [ngModel]="selectedUnit()"
                      (ngModelChange)="selectedUnit.set($event)"
                      class="w-full h-11 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
                    >
                      @for (u of availableUnitsForGroup(); track u) {
                        <option [value]="u">{{ unitLabels[u] }}</option>
                      }
                    </select>
                  </div>
                </div>
              </div>

              <!-- Live 10-Nutrient Preview -->
              <div class="bg-white/12 dark:bg-black/15 rounded-xl p-4 space-y-3">
                <div class="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Calories</p>
                    <p class="font-mono tabular-nums text-base font-bold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledPreview().calories }}
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Protein</p>
                    <p class="font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledPreview().protein }}g
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Iron</p>
                    <p class="font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledPreview().iron }}mg
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Calcium</p>
                    <p class="font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledPreview().calcium }}mg
                    </p>
                  </div>
                </div>

                <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-3 border-t border-[#E2E8E4] dark:border-[#27312C] text-[11px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                  <div>Carbs <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledPreview().carbs }}g</strong></div>
                  <div>Fat <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledPreview().fat }}g</strong></div>
                  <div>Fiber <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledPreview().fiber }}g</strong></div>
                  <div>Vit C <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledPreview().vitaminC }}mg</strong></div>
                  <div>K <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledPreview().potassium }}mg</strong></div>
                  <div>Na <strong class="text-[#141C18] dark:text-[#EFF3F1]">{{ scaledPreview().sodium }}mg</strong></div>
                </div>
              </div>

              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  (click)="addToPlate()"
                  class="flex-1 h-11 px-4 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <app-icon name="plus" [size]="16"></app-icon>
                  <span>Add to Plate</span>
                </button>
                <button
                  type="button"
                  (click)="logFoodDirectly()"
                  class="h-11 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#141C18] dark:text-[#EFF3F1] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] whitespace-nowrap"
                >
                  Log Single Item Now
                </button>
              </div>
            </div>
          }

          <!-- Food List -->
          <div class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl overflow-hidden">
            <div class="px-5 py-3 border-b border-[#E2E8E4] dark:border-[#27312C] flex items-center justify-between text-xs text-[#526059] dark:text-[#9AA8A1]">
              <span>Showing {{ filteredFoods().length }} foods</span>
              <span>Per 100 g reference</span>
            </div>

            @if (filteredFoods().length === 0) {
              <div class="p-8 text-center space-y-3">
                <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]">
                  No foods matched "{{ searchQuery() }}"
                </p>
                <button
                  type="button"
                  (click)="openCustomModal(searchQuery())"
                  class="h-10 px-4 rounded-xl bg-[#346250] dark:bg-[#67A88C] text-white dark:text-[#0E1512] text-xs font-semibold"
                >
                  Add "{{ searchQuery() || 'New Food' }}" as Custom Food
                </button>
              </div>
            } @else {
              <div class="divide-y divide-[#EDF2EF] dark:divide-[#222B26] max-h-[540px] overflow-y-auto">
                @for (food of filteredFoods(); track food.id) {
                  <div
                    class="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/25 dark:hover:bg-white/8 transition-colors cursor-pointer"
                    (click)="selectFood(food)"
                  >
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1] truncate">
                          {{ food.name }}
                        </p>
                      </div>
                      <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-0.5 truncate">
                        {{ food.category }}
                        <span aria-hidden="true"> · </span>
                        <span class="font-mono tabular-nums">
                          P {{ food.per100g.protein }}g · Fe {{ food.per100g.iron }}mg · Ca {{ food.per100g.calcium }}mg
                        </span>
                      </p>
                    </div>

                    <div class="flex items-center gap-2 shrink-0">
                      <span class="font-mono tabular-nums text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                        {{ food.per100g.calories }} <span class="text-[11px] font-normal text-[#526059] dark:text-[#9AA8A1]">kcal</span>
                      </span>
                      @if (food.isCustom) {
                        <button
                          type="button"
                          (click)="$event.stopPropagation(); store.deleteCustomFood(food.id)"
                          class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526059] hover:text-[#C43E3E]"
                          aria-label="Delete custom food"
                        >
                          <app-icon name="trash" [size]="14"></app-icon>
                        </button>
                      }
                      <button
                        type="button"
                        (click)="$event.stopPropagation(); selectFood(food)"
                        class="min-h-[36px] px-2.5 rounded-lg border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#346250] dark:text-[#67A88C] hover:bg-[#EBF3EF] dark:hover:bg-[#1C2E26] whitespace-nowrap"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- RIGHT COLUMN: MULTI-ITEM PLATE BUILDER -->
        <div class="lg:col-span-5 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5 lg:sticky lg:top-20">
          <div class="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E8E4] dark:border-[#27312C]">
            <div>
              <h3 class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                Multi-Item Plate Builder
              </h3>
              <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-0.5">
                Combine roti, dal, sabzi, rice &amp; curd into one meal
              </p>
            </div>
            @if (plate.itemCount() > 0) {
              <button
                type="button"
                (click)="plate.clear()"
                class="text-xs font-medium text-[#526059] hover:text-[#C43E3E] dark:text-[#9AA8A1]"
              >
                Clear
              </button>
            }
          </div>

          @if (plate.itemCount() === 0) {
            <div class="py-10 text-center space-y-2.5">
              <div class="w-11 h-11 mx-auto rounded-2xl bg-white/15 dark:bg-white/10 text-[#526059] dark:text-[#9AA8A1] flex items-center justify-center">
                <app-icon name="utensils" [size]="20"></app-icon>
              </div>
              <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]">Your plate is empty</p>
              <p class="text-xs text-[#526059] dark:text-[#9AA8A1] max-w-xs mx-auto">
                Select foods on the left, adjust weight, katori, or piece count, and tap Add to Plate to build a full meal.
              </p>
            </div>
          } @else {
            <!-- Meal Slot & Custom Title -->
            <div class="space-y-3">
              <div class="flex items-center gap-1 p-1 rounded-xl bg-white/12 dark:bg-white/8">
                @for (slot of mealSlots; track slot) {
                  <button
                    type="button"
                    (click)="plateMealType.set(slot)"
                    class="flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap"
                    [class]="
                      plateMealType() === slot
                        ? 'bg-white dark:bg-[#1E2622] text-[#141C18] dark:text-[#EFF3F1] shadow-xs'
                        : 'text-[#526059] dark:text-[#9AA8A1]'
                    "
                  >
                    {{ slot }}
                  </button>
                }
              </div>

              <input
                type="text"
                [ngModel]="plateTitle()"
                (ngModelChange)="plateTitle.set($event)"
                placeholder="Optional plate title (e.g., Dal Roti Lunch)"
                class="w-full h-10 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 text-sm text-[#141C18] dark:text-[#EFF3F1] placeholder:text-[#526059] dark:placeholder:text-[#8E9E96] focus:outline-none focus:ring-2 focus:ring-[#346250]"
              />
            </div>

            <!-- Staged Items -->
            <div class="divide-y divide-[#EDF2EF] dark:divide-[#222B26] max-h-[280px] overflow-y-auto">
              @for (item of plate.items(); track item.id) {
                <div class="py-3 flex items-center justify-between gap-2.5">
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1] truncate">
                      {{ item.name }}
                    </p>
                    <p class="font-mono tabular-nums text-xs text-[#526059] dark:text-[#9AA8A1]">
                      {{ item.quantity }} {{ item.unit }} ({{ item.grams }}g) · {{ item.nutrients.calories }} kcal · P {{ item.nutrients.protein }}g
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="plate.removeItem(item.id)"
                    class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526059] hover:text-[#C43E3E] shrink-0"
                    aria-label="Remove from plate"
                  >
                    <app-icon name="x" [size]="15"></app-icon>
                  </button>
                </div>
              }
            </div>

            <!-- Plate Running Totals -->
            <div class="pt-4 border-t border-[#E2E8E4] dark:border-[#27312C] space-y-3">
              <div class="flex items-baseline justify-between">
                <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">Plate Total</span>
                <span class="font-mono tabular-nums text-2xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
                  {{ plate.totals().calories }} <span class="text-xs font-normal text-[#526059]">kcal</span>
                </span>
              </div>

              <div class="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                <div class="bg-white/12 dark:bg-black/15 rounded-xl p-2.5">
                  <p class="font-sans text-[11px] text-[#526059] dark:text-[#9AA8A1]">Protein</p>
                  <p class="font-semibold text-[#141C18] dark:text-[#EFF3F1]">{{ plate.totals().protein }}g</p>
                </div>
                <div class="bg-white/12 dark:bg-black/15 rounded-xl p-2.5">
                  <p class="font-sans text-[11px] text-[#526059] dark:text-[#9AA8A1]">Iron</p>
                  <p class="font-semibold text-[#141C18] dark:text-[#EFF3F1]">{{ plate.totals().iron }}mg</p>
                </div>
                <div class="bg-white/12 dark:bg-black/15 rounded-xl p-2.5">
                  <p class="font-sans text-[11px] text-[#526059] dark:text-[#9AA8A1]">Calcium</p>
                  <p class="font-semibold text-[#141C18] dark:text-[#EFF3F1]">{{ plate.totals().calcium }}mg</p>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                @for (k of secondaryKeys; track k) {
                  <span>{{ meta[k].label }} {{ plate.totals()[k] }}{{ meta[k].unit }}</span>
                }
              </div>

              <button
                type="button"
                (click)="logFullPlate()"
                class="w-full h-12 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <app-icon name="check" [size]="17"></app-icon>
                <span>Log Plate ({{ plate.itemCount() }} {{ plate.itemCount() === 1 ? 'item' : 'items' }})</span>
              </button>
            </div>
          }
        </div>
      </div>

      <!-- CUSTOM FOOD MODAL -->
      @if (showCustomModal()) {
        <div
          class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          (click)="showCustomModal.set(false)"
        >
          <form
            (ngSubmit)="saveCustomFood()"
            (click)="$event.stopPropagation()"
            class="w-full sm:max-w-lg bg-white/55 dark:bg-[#0A0E0C]/60 backdrop-blur-md border border-[#141C18]/18 dark:border-white/18 rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div class="flex items-center justify-between px-6 py-4 border-b border-[#E2E8E4] dark:border-[#27312C]">
              <div>
                <h3 class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Create Custom Food
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  Saved locally in your browser and searchable offline anytime.
                </p>
              </div>
              <button
                type="button"
                (click)="showCustomModal.set(false)"
                class="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#526059] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622]"
                aria-label="Close"
              >
                <app-icon name="x" [size]="18"></app-icon>
              </button>
            </div>

            <div class="overflow-y-auto px-6 py-5 space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label class="block space-y-1 sm:col-span-2">
                  <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">Food Name *</span>
                  <input
                    type="text"
                    required
                    name="cfName"
                    [ngModel]="customForm().name"
                    (ngModelChange)="patchCustom('name', $event)"
                    placeholder="e.g., Homemade Protein Ladoo"
                    class="w-full h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] text-sm text-[#141C18] dark:text-[#EFF3F1]"
                  />
                </label>

                <label class="block space-y-1">
                  <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">Reference Serving Weight (g)</span>
                  <input
                    type="number"
                    min="1"
                    name="cfGrams"
                    [ngModel]="customForm().servingGrams"
                    (ngModelChange)="patchCustom('servingGrams', +$event)"
                    class="w-full h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1]"
                  />
                </label>

                <label class="block space-y-1">
                  <span class="text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">Default Unit</span>
                  <select
                    name="cfUnit"
                    [ngModel]="customForm().defaultUnit"
                    (ngModelChange)="patchCustom('defaultUnit', $event)"
                    class="w-full h-11 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] text-sm text-[#141C18] dark:text-[#EFF3F1]"
                  >
                    <option value="g">g</option>
                    <option value="piece">piece</option>
                    <option value="katori">katori</option>
                    <option value="cup">cup</option>
                    <option value="glass">glass</option>
                    <option value="plate">plate</option>
                  </select>
                </label>
              </div>

              <p class="text-xs font-medium text-[#141C18] dark:text-[#EFF3F1] pt-1">
                Nutrition per {{ customForm().servingGrams || 100 }} g serving
              </p>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Calories (kcal)</span>
                  <input type="number" min="0" step="any" name="cfCal" [ngModel]="customForm().calories" (ngModelChange)="patchCustom('calories', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Protein (g)</span>
                  <input type="number" min="0" step="any" name="cfPro" [ngModel]="customForm().protein" (ngModelChange)="patchCustom('protein', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Iron (mg)</span>
                  <input type="number" min="0" step="any" name="cfIron" [ngModel]="customForm().iron" (ngModelChange)="patchCustom('iron', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Calcium (mg)</span>
                  <input type="number" min="0" step="any" name="cfCalc" [ngModel]="customForm().calcium" (ngModelChange)="patchCustom('calcium', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Carbs (g)</span>
                  <input type="number" min="0" step="any" name="cfCarb" [ngModel]="customForm().carbs" (ngModelChange)="patchCustom('carbs', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Fat (g)</span>
                  <input type="number" min="0" step="any" name="cfFat" [ngModel]="customForm().fat" (ngModelChange)="patchCustom('fat', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Fiber (g)</span>
                  <input type="number" min="0" step="any" name="cfFib" [ngModel]="customForm().fiber" (ngModelChange)="patchCustom('fiber', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Vitamin C (mg)</span>
                  <input type="number" min="0" step="any" name="cfVitC" [ngModel]="customForm().vitaminC" (ngModelChange)="patchCustom('vitaminC', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Potassium (mg)</span>
                  <input type="number" min="0" step="any" name="cfPot" [ngModel]="customForm().potassium" (ngModelChange)="patchCustom('potassium', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
                <label class="block space-y-1">
                  <span class="text-xs text-[#526059] dark:text-[#9AA8A1]">Sodium (mg)</span>
                  <input type="number" min="0" step="any" name="cfSod" [ngModel]="customForm().sodium" (ngModelChange)="patchCustom('sodium', +$event)" class="w-full h-10 px-3 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono text-sm text-[#141C18] dark:text-[#EFF3F1]" />
                </label>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#141C18]/10 dark:border-white/10 bg-white/12 dark:bg-black/15">
              <button
                type="button"
                (click)="showCustomModal.set(false)"
                class="h-11 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#526059] dark:text-[#9AA8A1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="h-11 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold"
              >
                Save Custom Food
              </button>
            </div>
          </form>
        </div>
      }
    </div>
  `,
})
export class ManualEntryComponent {
  readonly store = inject(StoreService);
  readonly plate = inject(PlateBuilderService);
  @Output() mealSaved = new EventEmitter<void>();

  readonly categories: FoodCategory[] = FOOD_CATEGORIES;
  readonly meta = NUTRIENT_META;
  readonly secondaryKeys = SECONDARY_NUTRIENTS;
  readonly unitLabels = UNIT_LABELS;
  readonly mealSlots: MealType[] = ['morning', 'afternoon', 'evening', 'night'];
  readonly unitGroupList: Array<{ id: UnitGroup; label: string }> = [
    { id: 'weight', label: 'Weight (g / oz)' },
    { id: 'volume', label: 'Volume (katori / cup / ml)' },
    { id: 'size', label: 'Size / Piece' },
  ];

  readonly searchQuery = signal('');
  readonly selectedCategory = signal<FoodCategory | 'All'>('All');
  readonly selectedFood = signal<FoodItem | null>(null);
  readonly activeUnitGroup = signal<UnitGroup>('volume');
  readonly selectedUnit = signal<UnitType>('katori');
  readonly quantity = signal<number>(1);

  readonly plateMealType = signal<MealType>(this.store.preferredLogSlot());
  readonly plateTitle = signal('');

  readonly showCustomModal = signal(false);
  readonly customForm = signal({
    name: '',
    servingGrams: 100,
    defaultUnit: 'g' as UnitType,
    calories: 150,
    protein: 6,
    iron: 1.5,
    calcium: 40,
    carbs: 20,
    fat: 5,
    fiber: 3,
    vitaminC: 0,
    potassium: 180,
    sodium: 150,
  });

  readonly filteredFoods = computed<FoodItem[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.store.allFoods().filter((f) => {
      if (cat !== 'All' && f.category !== cat) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  });

  readonly availableUnitsForGroup = computed<UnitType[]>(() => UNIT_GROUPS[this.activeUnitGroup()]);

  readonly computedGrams = computed<number>(() => {
    const food = this.selectedFood();
    if (!food) return 0;
    return computeGramsForUnit(food, this.quantity(), this.selectedUnit());
  });

  readonly scaledPreview = computed<NutrientVector>(() => {
    const food = this.selectedFood();
    if (!food) {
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
    return scaleNutrients(food.per100g, this.computedGrams());
  });

  selectFood(food: FoodItem): void {
    this.selectedFood.set(food);
    const defaultU = food.defaultUnit || 'g';
    const grp = this.groupForUnit(defaultU);
    this.activeUnitGroup.set(grp);
    this.selectedUnit.set(defaultU);
    this.quantity.set(defaultU === 'g' || defaultU === 'ml' ? 100 : 1);
  }

  selectUnitGroup(group: UnitGroup): void {
    this.activeUnitGroup.set(group);
    const units = UNIT_GROUPS[group];
    const food = this.selectedFood();
    if (food && units.includes(food.defaultUnit)) {
      this.selectedUnit.set(food.defaultUnit);
    } else {
      this.selectedUnit.set(units[0]);
    }
    const nextUnit = this.selectedUnit();
    this.quantity.set(nextUnit === 'g' || nextUnit === 'ml' ? 100 : 1);
  }

  onQtyChange(val: string | number): void {
    const n = Number(val);
    if (Number.isFinite(n) && n >= 0) {
      this.quantity.set(n);
    }
  }

  stepQty(direction: 1 | -1): void {
    const u = this.selectedUnit();
    const step = u === 'g' || u === 'ml' ? 25 : 0.5;
    const next = Math.max(step, Math.round((this.quantity() + direction * step) * 100) / 100);
    this.quantity.set(next);
  }

  private buildCurrentMealItem(): MealItem | null {
    const food = this.selectedFood();
    if (!food) return null;
    const grams = Math.max(1, this.computedGrams());
    return {
      id: generateId('mi'),
      foodId: food.id,
      name: food.name,
      quantity: this.quantity(),
      unit: this.selectedUnit(),
      grams,
      per100g: { ...food.per100g },
      nutrients: scaleNutrients(food.per100g, grams),
      source: food.isCustom ? 'custom' : 'manual',
    };
  }

  addToPlate(): void {
    const item = this.buildCurrentMealItem();
    if (!item) return;
    this.plate.addItem(item);
    this.store.showToast(`Added ${item.name} (${item.grams}g) to plate`);
  }

  logFoodDirectly(): void {
    const item = this.buildCurrentMealItem();
    if (!item) return;
    const entry: MealEntry = {
      id: generateId('meal'),
      date: this.store.selectedDate(),
      mealType: this.plateMealType(),
      title: item.name,
      createdAt: new Date().toISOString(),
      items: [item],
      totals: { ...item.nutrients },
    };
    this.store.addMeal(entry);
    this.selectedFood.set(null);
    this.mealSaved.emit();
  }

  logFullPlate(): void {
    const items = this.plate.items();
    if (items.length === 0) return;
    const title =
      this.plateTitle().trim() ||
      (items.length === 1 ? items[0].name : `${items[0].name} + ${items.length - 1} more`);
    const entry: MealEntry = {
      id: generateId('meal'),
      date: this.store.selectedDate(),
      mealType: this.plateMealType(),
      title,
      createdAt: new Date().toISOString(),
      items: [...items],
      totals: sumNutrients(items.map((i) => i.nutrients)),
    };
    this.store.addMeal(entry);
    this.plate.clear();
    this.plateTitle.set('');
    this.mealSaved.emit();
  }

  openCustomModal(prefillName = ''): void {
    this.customForm.set({
      name: prefillName,
      servingGrams: 100,
      defaultUnit: 'g',
      calories: 150,
      protein: 6,
      iron: 1.5,
      calcium: 40,
      carbs: 20,
      fat: 5,
      fiber: 3,
      vitaminC: 0,
      potassium: 180,
      sodium: 150,
    });
    this.showCustomModal.set(true);
  }

  patchCustom<K extends keyof ReturnType<ManualEntryComponent['customForm']>>(
    key: K,
    value: ReturnType<ManualEntryComponent['customForm']>[K]
  ): void {
    this.customForm.update((f) => ({ ...f, [key]: value }));
  }

  saveCustomFood(): void {
    const f = this.customForm();
    const cleanName = f.name.trim();
    if (!cleanName) return;
    const refGrams = Math.max(1, Number(f.servingGrams) || 100);
    const ratio = 100 / refGrams;

    const per100g: NutrientVector = {
      calories: Math.round((Number(f.calories) || 0) * ratio),
      protein: +((Number(f.protein) || 0) * ratio).toFixed(1),
      iron: +((Number(f.iron) || 0) * ratio).toFixed(1),
      calcium: Math.round((Number(f.calcium) || 0) * ratio),
      carbs: +((Number(f.carbs) || 0) * ratio).toFixed(1),
      fat: +((Number(f.fat) || 0) * ratio).toFixed(1),
      fiber: +((Number(f.fiber) || 0) * ratio).toFixed(1),
      vitaminC: Math.round((Number(f.vitaminC) || 0) * ratio),
      potassium: Math.round((Number(f.potassium) || 0) * ratio),
      sodium: Math.round((Number(f.sodium) || 0) * ratio),
    };

    const newFood: FoodItem = {
      id: generateId('custom'),
      name: cleanName,
      aliases: [],
      category: 'Custom',
      per100g,
      defaultUnit: f.defaultUnit,
      unitWeights: {
        [f.defaultUnit]: refGrams,
        medium: refGrams,
        piece: refGrams,
      },
      isCustom: true,
    };

    this.store.addCustomFood(newFood);
    this.showCustomModal.set(false);
    this.selectFood(newFood);
  }

  private groupForUnit(unit: UnitType): UnitGroup {
    if (UNIT_GROUPS.weight.includes(unit)) return 'weight';
    if (UNIT_GROUPS.volume.includes(unit)) return 'volume';
    return 'size';
  }
}
