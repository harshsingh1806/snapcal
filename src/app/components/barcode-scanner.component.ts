import {
  Component,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { ApiService } from '../services/api.service';
import { StoreService } from '../services/store.service';
import { PlateBuilderService } from '../services/plate-builder.service';
import {
  BarcodeProduct,
  FoodItem,
  LabelAnalysisResult,
  MealEntry,
  MealItem,
  MealType,
  NUTRIENT_META,
  NutrientVector,
  SECONDARY_NUTRIENTS,
  generateId,
  guessCurrentMealType,
  scaleNutrients,
} from '../models/nutrition.models';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-barcode-scanner',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h2 class="font-display text-2xl font-bold text-[#141C18] dark:text-[#EFF3F1]">
          Barcode &amp; Nutrition Label Scanner
        </h2>
        <p class="text-sm text-[#526059] dark:text-[#9AA8A1] mt-1">
          Scan packaged foods via live camera or enter the barcode number. If a product isn't in Open Food Facts, snap its nutrition label with Gemini Vision.
        </p>
      </div>

      @if (errorMsg()) {
        <div class="p-4 rounded-2xl border border-[#C43E3E]/40 bg-[#C43E3E]/5 dark:bg-[#C43E3E]/10 flex items-start gap-3">
          <app-icon name="alert" [size]="18" customClass="text-[#C43E3E] dark:text-[#F07878] shrink-0 mt-0.5"></app-icon>
          <p class="text-sm text-[#141C18] dark:text-[#EFF3F1]">{{ errorMsg() }}</p>
        </div>
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- LEFT: Camera Scanner & Manual Entry -->
        <div class="lg:col-span-6 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6 space-y-5">
          <!-- Live Scanner Box -->
          @if (scanning()) {
            <div class="space-y-3">
              <div class="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
                <video #barcodeVideo autoplay playsinline muted class="w-full h-full object-cover"></video>
                <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div class="w-3/4 h-24 border-2 border-[#67A88C] rounded-xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"></div>
                </div>
              </div>
              <div class="flex items-center justify-between gap-2">
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                  Align the barcode inside the frame (EAN-13 / UPC-A)
                </p>
                <button
                  type="button"
                  (click)="stopScanner()"
                  class="h-10 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#141C18] dark:text-[#EFF3F1]"
                >
                  Stop Camera
                </button>
              </div>
            </div>
          } @else {
            <div class="rounded-2xl border border-dashed border-[#141C18]/20 dark:border-white/20 bg-transparent p-7 text-center space-y-4">
              <div class="w-12 h-12 mx-auto rounded-2xl bg-[#346250]/12 dark:bg-[#67A88C]/15 text-[#346250] dark:text-[#67A88C] flex items-center justify-center">
                <app-icon name="barcode" [size]="24"></app-icon>
              </div>
              <div>
                <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Scan a Packaged Food Barcode
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1] mt-1">
                  Great for milk cartons, curd tubs, biscuits, oats, protein bars, and packaged groceries.
                </p>
              </div>
              <button
                type="button"
                (click)="startScanner()"
                class="h-11 px-5 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <app-icon name="camera" [size]="16"></app-icon>
                <span>Start Live Barcode Scanner</span>
              </button>
            </div>
          }

          <!-- Manual Barcode Input -->
          <form (ngSubmit)="lookupManualCode()" class="space-y-2 pt-2 border-t border-[#E2E8E4] dark:border-[#27312C]">
            <label for="barcode-input" class="block text-xs font-medium text-[#526059] dark:text-[#9AA8A1]">
              Or enter barcode number manually
            </label>
            <div class="flex gap-2">
              <input
                id="barcode-input"
                name="manualBarcode"
                type="text"
                inputmode="numeric"
                [ngModel]="manualCode()"
                (ngModelChange)="manualCode.set($event)"
                placeholder="e.g., 8901058851564"
                class="flex-1 h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono tabular-nums text-sm text-[#141C18] dark:text-[#EFF3F1] focus:outline-none focus:ring-2 focus:ring-[#346250]"
              />
              <button
                type="submit"
                [disabled]="loading()"
                class="h-11 px-4 rounded-xl bg-[#141C18] dark:bg-[#EFF3F1] text-white dark:text-[#101412] text-xs font-semibold whitespace-nowrap disabled:opacity-50"
              >
                {{ loading() ? 'Searching...' : 'Look Up' }}
              </button>
            </div>
          </form>

          <!-- Direct Nutrition Label Photo Fallback Trigger -->
          <div class="pt-4 border-t border-[#E2E8E4] dark:border-[#27312C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p class="text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                Nutrition Label Photo Reader
              </p>
              <p class="text-xs text-[#526059] dark:text-[#9AA8A1]">
                Snap the back-of-pack table directly if a regional item isn't listed.
              </p>
            </div>
            <label class="h-10 px-3.5 rounded-xl border border-[#346250] dark:border-[#67A88C] text-[#346250] dark:text-[#67A88C] hover:bg-[#EBF3EF] dark:hover:bg-[#1C2E26] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
              <app-icon name="camera" [size]="15"></app-icon>
              <span>{{ readingLabel() ? 'Reading...' : 'Scan Label Photo' }}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                class="hidden"
                [disabled]="readingLabel()"
                (change)="onLabelFileSelected($event)"
              />
            </label>
          </div>
        </div>

        <!-- RIGHT: Result / Fallback / Scaler -->
        <div class="lg:col-span-6 bg-white/12 dark:bg-[#060908]/18 backdrop-blur-[1.5px] border border-[#141C18]/18 dark:border-white/18 rounded-2xl p-5 sm:p-6">
          @if (loading() || readingLabel()) {
            <div class="py-10 space-y-4">
              <p class="text-sm font-medium text-[#141C18] dark:text-[#EFF3F1]">
                {{ readingLabel() ? 'Reading nutrition facts table with Gemini Vision...' : 'Checking Open Food Facts database...' }}
              </p>
              <div class="h-16 rounded-xl bg-[#F1F5F2] dark:bg-[#1E2622] animate-pulse"></div>
              <div class="h-24 rounded-xl bg-[#F1F5F2] dark:bg-[#1E2622] animate-pulse"></div>
            </div>
          } @else if (notFoundCode()) {
            <!-- Not Found Fallback Card -->
            <div class="py-6 space-y-4">
              <div class="space-y-1">
                <p class="text-xs font-medium text-[#B4690E] dark:text-[#E7A64B]">
                  Not found in Open Food Facts · Code {{ notFoundCode() }}
                </p>
                <h3 class="font-display text-lg font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Read its printed nutrition label instead
                </h3>
                <p class="text-sm text-[#526059] dark:text-[#9AA8A1]">
                  Many regional Indian packaged foods aren't indexed yet. Take a quick photo of the Nutritional Information table on the back of the packet and Gemini Vision will extract all values automatically.
                </p>
              </div>
              <div class="flex flex-wrap gap-2.5">
                <label class="h-11 px-4 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
                  <app-icon name="camera" [size]="16"></app-icon>
                  <span>Scan Nutrition Label Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    class="hidden"
                    (change)="onLabelFileSelected($event)"
                  />
                </label>
                <button
                  type="button"
                  (click)="switchToManual.emit()"
                  class="h-11 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#141C18] dark:text-[#EFF3F1] whitespace-nowrap"
                >
                  Create Custom Food
                </button>
              </div>
            </div>
          } @else {
            @if (resolvedItem(); as prod) {
            <!-- Found Product / Label Result Scaler -->
            <div class="space-y-5">
              <div class="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E8E4] dark:border-[#27312C]">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-[#346250] dark:text-[#67A88C]">
                    {{ prod.source === 'label' ? 'Extracted from Nutrition Label' : 'Open Food Facts · ' + prod.barcode }}
                    @if (prod.brand) {
                      <span aria-hidden="true"> · </span>{{ prod.brand }}
                    }
                  </p>
                  <input
                    type="text"
                    [ngModel]="prod.name"
                    (ngModelChange)="updateResolvedName($event)"
                    class="font-display text-lg font-bold text-[#141C18] dark:text-[#EFF3F1] bg-transparent border-b border-transparent hover:border-[#E2E8E4] focus:border-[#346250] focus:outline-none w-full mt-0.5"
                    aria-label="Product name"
                  />
                </div>
                <button
                  type="button"
                  (click)="clearResolved()"
                  class="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#526059] hover:bg-[#F1F5F2] dark:hover:bg-[#1E2622] shrink-0"
                  aria-label="Clear result"
                >
                  <app-icon name="x" [size]="17"></app-icon>
                </button>
              </div>

              @if (prod.hasIncompleteMicros) {
                <div class="p-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#141C18]/12 dark:border-white/14 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <span class="text-[#526059] dark:text-[#9AA8A1]">
                    This listing is missing iron/calcium details. Want to scan the back nutrition label for fuller data?
                  </span>
                  <label class="px-3 py-1.5 rounded-lg border border-[#346250] dark:border-[#67A88C] text-[#346250] dark:text-[#67A88C] font-semibold cursor-pointer whitespace-nowrap shrink-0 text-center">
                    Scan Label
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      class="hidden"
                      (change)="onLabelFileSelected($event)"
                    />
                  </label>
                </div>
              }

              <!-- Weight Input -->
              <div class="space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <label for="barcode-grams" class="text-xs font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                    Portion Weight (g)
                  </label>
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      (click)="portionGrams.set(prod.servingSizeGrams)"
                      class="px-2.5 py-1 rounded-lg border border-[#E2E8E4] dark:border-[#27312C] text-[11px] text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]"
                    >
                      1 serving ({{ prod.servingSizeGrams }}g)
                    </button>
                    <button
                      type="button"
                      (click)="portionGrams.set(100)"
                      class="px-2.5 py-1 rounded-lg border border-[#E2E8E4] dark:border-[#27312C] text-[11px] text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1]"
                    >
                      100g
                    </button>
                  </div>
                </div>
                <input
                  id="barcode-grams"
                  type="number"
                  min="1"
                  step="any"
                  [ngModel]="portionGrams()"
                  (ngModelChange)="portionGrams.set(Math.max(1, +$event || 1))"
                  class="w-full h-11 px-3.5 rounded-xl bg-white/12 dark:bg-black/15 border border-[#E2E8E4] dark:border-[#27312C] font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]"
                />
              </div>

              <!-- Scaled Nutrition -->
              <div class="bg-white/12 dark:bg-black/15 rounded-xl p-4 space-y-3">
                <div class="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Calories</p>
                    <p class="font-mono tabular-nums text-base font-bold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledResolved().calories }}
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Protein</p>
                    <p class="font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledResolved().protein }}g
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Iron</p>
                    <p class="font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledResolved().iron }}mg
                    </p>
                  </div>
                  <div>
                    <p class="text-[11px] text-[#526059] dark:text-[#9AA8A1]">Calcium</p>
                    <p class="font-mono tabular-nums text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                      {{ scaledResolved().calcium }}mg
                    </p>
                  </div>
                </div>
                <div class="grid grid-cols-3 gap-1.5 pt-2.5 border-t border-[#E2E8E4] dark:border-[#27312C] text-[11px] font-mono tabular-nums text-[#526059] dark:text-[#9AA8A1]">
                  @for (k of secondaryKeys; track k) {
                    <span>{{ meta[k].label }} {{ scaledResolved()[k] }}{{ meta[k].unit }}</span>
                  }
                </div>
              </div>

              <!-- Meal Slot & Actions -->
              <div class="flex items-center gap-1 p-1 rounded-xl bg-white/12 dark:bg-white/8">
                @for (slot of mealSlots; track slot) {
                  <button
                    type="button"
                    (click)="mealType.set(slot)"
                    class="flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors"
                    [class]="
                      mealType() === slot
                        ? 'bg-white/55 dark:bg-white/15 text-[#141C18] dark:text-[#EFF3F1] shadow-xs'
                        : 'text-[#526059] dark:text-[#9AA8A1]'
                    "
                  >
                    {{ slot }}
                  </button>
                }
              </div>

              <div class="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  (click)="logResolved()"
                  class="flex-1 h-11 px-4 rounded-xl bg-[#346250] hover:bg-[#284E3F] dark:bg-[#67A88C] dark:hover:bg-[#7BBEA1] text-white dark:text-[#0E1512] text-sm font-semibold whitespace-nowrap"
                >
                  Log to {{ store.selectedDate() }}
                </button>
                <button
                  type="button"
                  (click)="addResolvedToPlate()"
                  class="h-11 px-4 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-sm font-medium text-[#141C18] dark:text-[#EFF3F1] whitespace-nowrap"
                >
                  Add to Plate
                </button>
                <button
                  type="button"
                  (click)="saveAsCustomFood()"
                  class="h-11 px-3.5 rounded-xl border border-[#E2E8E4] dark:border-[#27312C] text-xs font-medium text-[#526059] dark:text-[#9AA8A1] hover:text-[#141C18] dark:hover:text-[#EFF3F1] whitespace-nowrap"
                >
                  Save Offline
                </button>
              </div>
            </div>
            } @else {
              <!-- Clean Empty State -->
              <div class="py-12 text-center space-y-3">
                <div class="w-11 h-11 mx-auto rounded-2xl bg-white/15 dark:bg-white/10 text-[#526059] dark:text-[#9AA8A1] flex items-center justify-center">
                  <app-icon name="info" [size]="20"></app-icon>
                </div>
                <h3 class="font-display text-base font-semibold text-[#141C18] dark:text-[#EFF3F1]">
                  Ready for a barcode or label
                </h3>
                <p class="text-xs text-[#526059] dark:text-[#9AA8A1] max-w-xs mx-auto leading-relaxed">
                  Start the live camera scanner, type a barcode number on the left, or snap a nutrition label photo. For homemade dal, roti, or sabzi without barcodes, use <strong>Snap Food</strong>.
                </p>
              </div>
            }
          }
        </div>
      </div>
    </div>
  `,
})
export class BarcodeScannerComponent implements OnDestroy {
  readonly api = inject(ApiService);
  readonly store = inject(StoreService);
  readonly plate = inject(PlateBuilderService);

  @Output() mealSaved = new EventEmitter<void>();
  @Output() switchToManual = new EventEmitter<void>();
  @ViewChild('barcodeVideo') videoEl?: ElementRef<HTMLVideoElement>;

  readonly Math = Math;
  readonly meta = NUTRIENT_META;
  readonly secondaryKeys = SECONDARY_NUTRIENTS;
  readonly mealSlots: MealType[] = ['morning', 'afternoon', 'evening', 'night'];

  readonly scanning = signal(false);
  readonly loading = signal(false);
  readonly readingLabel = signal(false);
  readonly manualCode = signal('');
  readonly errorMsg = signal('');
  readonly notFoundCode = signal('');
  readonly portionGrams = signal(30);
  readonly mealType = signal<MealType>(this.store.preferredLogSlot());

  readonly resolvedItem = signal<{
    name: string;
    brand?: string;
    barcode?: string;
    servingSizeGrams: number;
    per100g: NutrientVector;
    source: 'barcode' | 'label';
    hasIncompleteMicros?: boolean;
  } | null>(null);

  private zxingControls: IScannerControls | null = null;
  private nativeStream: MediaStream | null = null;
  private nativeTimer: ReturnType<typeof setInterval> | null = null;

  readonly scaledResolved = computed<NutrientVector>(() => {
    const item = this.resolvedItem();
    if (!item) {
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
    return scaleNutrients(item.per100g, this.portionGrams());
  });

  ngOnDestroy(): void {
    this.stopScanner();
  }

  async startScanner(): Promise<void> {
    this.errorMsg.set('');
    this.notFoundCode.set('');

    if (!navigator.mediaDevices?.getUserMedia) {
      this.errorMsg.set('Live camera is unavailable in this browser. Enter the barcode manually or scan a nutrition label photo.');
      return;
    }

    this.scanning.set(true);

    // Wait a tick for the video element to mount
    setTimeout(async () => {
      const video = this.videoEl?.nativeElement;
      if (!video) {
        this.scanning.set(false);
        return;
      }

      // Try native BarcodeDetector first if supported, otherwise use @zxing/browser
      const win = window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      };

      if (typeof win.BarcodeDetector === 'function') {
        try {
          const detector = new win.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
          });
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          });
          this.nativeStream = stream;
          video.srcObject = stream;
          await video.play();

          this.nativeTimer = setInterval(async () => {
            if (!video || video.readyState < 2) return;
            try {
              const codes = await detector.detect(video);
              if (codes.length > 0 && codes[0].rawValue) {
                const foundCode = codes[0].rawValue;
                this.stopScanner();
                this.manualCode.set(foundCode);
                await this.fetchBarcode(foundCode);
              }
            } catch {
              // ignore transient frame decode errors
            }
          }, 350);
          return;
        } catch {
          // fall through to ZXing
        }
      }

      try {
        const reader = new BrowserMultiFormatReader();
        this.zxingControls = await reader.decodeFromVideoDevice(undefined, video, (result) => {
          if (result) {
            const text = result.getText();
            if (text) {
              this.stopScanner();
              this.manualCode.set(text);
              void this.fetchBarcode(text);
            }
          }
        });
      } catch {
        this.stopScanner();
        this.errorMsg.set('Could not access the camera for barcode scanning. You can enter the barcode manually or upload a nutrition label photo.');
      }
    }, 40);
  }

  stopScanner(): void {
    if (this.nativeTimer) {
      clearInterval(this.nativeTimer);
      this.nativeTimer = null;
    }
    if (this.nativeStream) {
      this.nativeStream.getTracks().forEach((t) => t.stop());
      this.nativeStream = null;
    }
    if (this.zxingControls) {
      try {
        this.zxingControls.stop();
      } catch {
        // ignore
      }
      this.zxingControls = null;
    }
    this.scanning.set(false);
  }

  async lookupManualCode(): Promise<void> {
    const code = this.manualCode().trim();
    if (!code) return;
    await this.fetchBarcode(code);
  }

  private async fetchBarcode(code: string): Promise<void> {
    this.errorMsg.set('');
    this.notFoundCode.set('');
    this.resolvedItem.set(null);
    this.loading.set(true);

    try {
      const data: BarcodeProduct = await this.api.lookupBarcode(code);
      if (!data.found || !data.per100g) {
        this.notFoundCode.set(code);
        return;
      }
      const servingG = data.servingSizeGrams || 30;
      this.portionGrams.set(servingG);
      this.resolvedItem.set({
        name: data.productName || 'Packaged Food',
        brand: data.brand,
        barcode: data.barcode,
        servingSizeGrams: servingG,
        per100g: data.per100g,
        source: 'barcode',
        hasIncompleteMicros: data.hasIncompleteMicros,
      });
    } catch (err) {
      this.errorMsg.set(err instanceof Error ? err.message : 'Barcode lookup failed.');
    } finally {
      this.loading.set(false);
    }
  }

  async onLabelFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    this.errorMsg.set('');
    this.notFoundCode.set('');
    this.readingLabel.set(true);

    try {
      const compressed = await this.api.compressImage(file, 1400, 0.85);
      const result: LabelAnalysisResult = await this.api.analyzeNutritionLabel(
        compressed.dataUrl,
        compressed.mimeType
      );
      const servingG = Math.max(1, Math.round(result.servingSizeGrams || 30));
      this.portionGrams.set(servingG);
      this.resolvedItem.set({
        name: result.productName || 'Packaged Food',
        brand: result.brand,
        servingSizeGrams: servingG,
        per100g: result.per100g,
        source: 'label',
        hasIncompleteMicros: false,
      });
      this.store.showToast('Nutrition label read successfully');
    } catch (err) {
      this.errorMsg.set(err instanceof Error ? err.message : 'Could not read nutrition label photo.');
    } finally {
      this.readingLabel.set(false);
    }
  }

  updateResolvedName(name: string): void {
    this.resolvedItem.update((r) => (r ? { ...r, name } : null));
  }

  clearResolved(): void {
    this.resolvedItem.set(null);
    this.notFoundCode.set('');
  }

  private toMealItem(): MealItem | null {
    const item = this.resolvedItem();
    if (!item) return null;
    const grams = Math.max(1, this.portionGrams());
    return {
      id: generateId('mi'),
      name: item.brand ? `${item.name} (${item.brand})` : item.name,
      quantity: grams,
      unit: 'g',
      grams,
      per100g: { ...item.per100g },
      nutrients: scaleNutrients(item.per100g, grams),
      source: item.source,
    };
  }

  logResolved(): void {
    const mi = this.toMealItem();
    if (!mi) return;
    const entry: MealEntry = {
      id: generateId('meal'),
      date: this.store.selectedDate(),
      mealType: this.mealType(),
      title: mi.name,
      createdAt: new Date().toISOString(),
      items: [mi],
      totals: { ...mi.nutrients },
    };
    this.store.addMeal(entry);
    this.clearResolved();
    this.mealSaved.emit();
  }

  addResolvedToPlate(): void {
    const mi = this.toMealItem();
    if (!mi) return;
    this.plate.addItem(mi);
    this.store.showToast(`Added ${mi.name} to Plate Builder`);
  }

  saveAsCustomFood(): void {
    const item = this.resolvedItem();
    if (!item) return;
    const custom: FoodItem = {
      id: generateId('custom'),
      name: item.brand ? `${item.name} (${item.brand})` : item.name,
      aliases: item.barcode ? [item.barcode] : [],
      category: 'Custom',
      per100g: { ...item.per100g },
      defaultUnit: 'g',
      unitWeights: {
        piece: item.servingSizeGrams,
        medium: item.servingSizeGrams,
      },
      isCustom: true,
    };
    this.store.addCustomFood(custom);
  }
}
