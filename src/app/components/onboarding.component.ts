import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { TARGET_PRESETS, TargetPreset } from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="min-h-screen flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <!-- Subtle top bar with only wordmark and theme toggle -->
      <header class="w-full max-w-5xl mx-auto flex items-center justify-between">
        <span class="font-display text-xl font-bold tracking-tight text-[#141C18] dark:text-[#EFF3F1] whitespace-nowrap">
          SnapCal
        </span>
        <button
          type="button"
          (click)="store.toggleTheme()"
          class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#141C18]/18 dark:border-white/18 bg-white/15 dark:bg-[#060908]/22 backdrop-blur-[1.5px] text-[#2A3630] dark:text-[#C8D4CE] hover:bg-white/30 dark:hover:bg-white/10 transition-colors"
          aria-label="Toggle dark mode"
        >
          <app-icon [name]="isDark() ? 'sun' : 'moon'" [size]="18"></app-icon>
        </button>
      </header>

      <main class="w-full max-w-5xl mx-auto my-auto py-10">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <!-- Left Editorial Context -->
          <div class="lg:col-span-6 space-y-6">
            <p class="text-xs font-medium tracking-wide text-[#346250] dark:text-[#67A88C]">
              Free · No account needed · Stored locally on your device
            </p>
            <h1 class="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#141C18] dark:text-[#EFF3F1] leading-[1.12]">
              Snap your plate. Enter the weight. Know every nutrient.
            </h1>
            <p class="text-base text-[#526059] dark:text-[#9AA8A1] leading-relaxed max-w-lg">
              Built for homemade Indian meals and everyday groceries. Photograph dal, roti, or sabzi and only confirm their weight in grams—or scan packaged barcodes and explore 124 offline Indian foods.
            </p>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E2E8E4] dark:border-[#27312C]">
              <div class="pt-4">
                <p class="font-mono tabular-nums text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">10 nutrients</p>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-1">Calories, protein, iron, calcium &amp; 6 more</p>
              </div>
              <div class="pt-4">
                <p class="font-mono tabular-nums text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">124 foods</p>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-1">Offline Indian database with katori &amp; piece math</p>
              </div>
              <div class="pt-4">
                <p class="font-mono tabular-nums text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">100% local</p>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-1">Private browser storage, zero login friction</p>
              </div>
            </div>
          </div>

          <!-- Right Single-Elevation Onboarding Card -->
          <div class="lg:col-span-6">
            <form
              (ngSubmit)="submit()"
              class="bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div>
                <h2 class="font-display text-xl font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Start tracking in seconds
                </h2>
                <p class="text-sm text-[#526059] dark:text-[#9AA8A1] mt-1">
                  Enter your first name and pick a starting daily target. You can customize every number later.
                </p>
              </div>

              <div class="space-y-2">
                <label
                  for="onboarding-name"
                  class="block text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]"
                >
                  Your first name
                </label>
                <input
                  id="onboarding-name"
                  name="firstName"
                  type="text"
                  autocomplete="given-name"
                  [ngModel]="name()"
                  (ngModelChange)="name.set($event); errorMsg.set('')"
                  placeholder="e.g., Aarav, Meera, Harsh"
                  class="w-full h-12 px-4 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/18 dark:border-white/18 text-[#141C18] dark:text-[#EFF3F1] placeholder:text-[#526059] dark:placeholder:text-[#8E9E96] focus:outline-none focus:ring-2 focus:ring-[#346250] dark:focus:ring-[#67A88C]"
                />
                @if (errorMsg()) {
                  <p class="text-xs text-[#C43E3E] dark:text-[#F07878]">{{ errorMsg() }}</p>
                }
              </div>

              <div class="space-y-2.5">
                <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]">
                  Starting daily targets
                </p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  @for (preset of presets; track preset.id) {
                    <button
                      type="button"
                      (click)="selectedPresetId.set(preset.id)"
                      class="text-left p-3.5 rounded-xl border transition-colors min-h-[68px]"
                      [class]="
                        selectedPresetId() === preset.id
                          ? 'border-[#346250] dark:border-[#67A88C] bg-[#346250]/12 dark:bg-[#67A88C]/18'
                          : 'border-[#141C18]/15 dark:border-white/15 bg-white/10 dark:bg-black/15 hover:border-[#346250]/50 dark:hover:border-[#67A88C]/50'
                      "
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-sm font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                          {{ preset.name }}
                        </span>
                        @if (selectedPresetId() === preset.id) {
                          <app-icon name="check" [size]="15" customClass="text-[#346250] dark:text-[#67A88C] shrink-0"></app-icon>
                        }
                      </div>
                      <p class="font-mono tabular-nums text-[11px] text-[#526059] dark:text-[#9AA8A1] mt-1 leading-snug">
                        {{ preset.subtitle }}
                      </p>
                    </button>
                  }
                </div>
              </div>

              <button
                type="submit"
                class="w-full h-12 px-6 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Open My Daily Dashboard</span>
                <app-icon name="arrow-right" [size]="16"></app-icon>
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer class="w-full max-w-5xl mx-auto pt-4 text-xs text-[#526059] dark:text-[#9AA8A1] flex flex-wrap items-center justify-between gap-2">
        <span>SnapCal · Local-first nutrition log</span>
        <span>Works offline for manual food tracking &amp; daily history</span>
      </footer>
    </div>
  `,
})
export class OnboardingComponent {
  readonly store = inject(StoreService);
  readonly presets: TargetPreset[] = TARGET_PRESETS;
  readonly name = signal('');
  readonly selectedPresetId = signal(TARGET_PRESETS[0].id);
  readonly errorMsg = signal('');

  isDark(): boolean {
    return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  }

  submit(): void {
    const clean = this.name().trim();
    if (!clean) {
      this.errorMsg.set('Please enter your first name to continue.');
      return;
    }
    const preset = this.presets.find((p) => p.id === this.selectedPresetId()) ?? this.presets[0];
    this.store.completeOnboarding(clean, preset.targets);
  }
}
