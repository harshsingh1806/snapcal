import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-ambient-background',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-white dark:bg-[#030504] transition-colors duration-300"
      aria-hidden="true"
    >
      <video
        #bgVideo
        autoplay
        loop
        muted
        playsinline
        preload="auto"
        [muted]="true"
        [loop]="true"
        [autoplay]="true"
        (loadeddata)="ensurePlaying()"
        (canplay)="ensurePlaying()"
        (pause)="onUnexpectedPause()"
        (ended)="ensurePlaying()"
        class="w-full h-full object-cover invert opacity-90 contrast-125 mix-blend-multiply dark:invert-0 dark:opacity-100 dark:contrast-115 dark:mix-blend-screen"
      >
        <source
          src="/assets/aistudio/13495-248644905_medium_64a31263.mp4"
          type="video/mp4"
        />
      </video>
    </div>
  `,
})
export class AmbientBackgroundComponent implements AfterViewInit, OnDestroy {
  @ViewChild('bgVideo') bgVideo?: ElementRef<HTMLVideoElement>;

  private readonly resumeHandler = () => {
    this.ensurePlaying();
  };

  private readonly visibilityHandler = () => {
    if (document.visibilityState === 'visible') {
      this.ensurePlaying();
    }
  };

  ngAfterViewInit(): void {
    const video = this.bgVideo?.nativeElement;
    if (video) {
      video.defaultMuted = true;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      this.ensurePlaying();
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.resumeHandler, { passive: true });
      window.addEventListener('keydown', this.resumeHandler, { passive: true });
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.resumeHandler);
      window.removeEventListener('keydown', this.resumeHandler);
      document.removeEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  ensurePlaying(): void {
    const video = this.bgVideo?.nativeElement;
    if (!video) return;
    video.muted = true;
    video.loop = true;
    if (video.paused) {
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Will retry on next user gesture
        });
      }
    }
  }

  onUnexpectedPause(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      this.ensurePlaying();
    }
  }
}
