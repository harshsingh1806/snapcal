import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';

@Component({
  selector: 'app-plexus-background',
  standalone: true,
  template: `
    <div
      class="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#F7F9F8] dark:bg-[#060807] transition-colors duration-300"
      aria-hidden="true"
    >
      <video
        #bgVideo
        src="/assets/aistudio/13495-248644905_medium_64a31263.mp4"
        autoplay
        muted
        loop
        playsinline
        preload="auto"
        class="w-full h-full object-cover transition-opacity duration-300 invert contrast-125 opacity-[0.34] mix-blend-multiply dark:invert-0 dark:contrast-110 dark:opacity-[0.72] dark:mix-blend-screen"
      ></video>

      <!-- Subtle edge atmospheric vignette to preserve crisp card & text legibility -->
      <div
        class="absolute inset-0 bg-gradient-to-b from-[#F7F9F8]/35 via-transparent to-[#F7F9F8]/55 dark:from-[#060807]/40 dark:via-transparent dark:to-[#060807]/60"
      ></div>
    </div>
  `,
})
export class PlexusBackgroundComponent implements AfterViewInit {
  @ViewChild('bgVideo') videoRef?: ElementRef<HTMLVideoElement>;

  ngAfterViewInit(): void {
    const video = this.videoRef?.nativeElement;
    if (!video) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    video.muted = true;
    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay may be deferred until first user interaction in strict browsers
      });
    }
  }
}
