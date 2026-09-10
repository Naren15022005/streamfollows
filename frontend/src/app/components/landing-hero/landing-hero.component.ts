import { Component, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

interface PlatformItem {
  name: string;
  icon: string;
  className: string;
}

@Component({
  selector: 'app-landing-hero',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './landing-hero.component.html',
  styleUrls: ['./landing-hero.component.css']
})
export class LandingHeroComponent implements OnInit, OnDestroy {
  @Output() openRegisterModal = new EventEmitter<void>();
  @Output() exploreRequested = new EventEmitter<void>();

  platforms: PlatformItem[] = [
    { name: 'Kick', icon: 'icon-kick', className: 'kick' },
    { name: 'Twitch', icon: 'fa-brands fa-twitch', className: 'twitch' },
    { name: 'YouTube', icon: 'fa-brands fa-youtube', className: 'youtube' },
    { name: 'TikTok', icon: 'fa-brands fa-tiktok', className: 'tiktok' },
    { name: 'Instagram', icon: 'fa-brands fa-instagram', className: 'instagram' }
  ];

  activeIndex = 0;
  private autoPlayTimer: ReturnType<typeof setInterval> | null = null;
  private isPaused = false;

  ngOnInit(): void {
    this.startAutoPlay();
  }

  ngOnDestroy(): void {
    this.stopAutoPlay();
  }

  pauseCarousel(): void {
    this.isPaused = true;
  }

  resumeCarousel(): void {
    this.isPaused = false;
  }

  private startAutoPlay(): void {
    this.stopAutoPlay();
    this.autoPlayTimer = setInterval(() => {
      if (!this.isPaused) {
        this.activeIndex = (this.activeIndex + 1) % this.platforms.length;
      }
    }, 3500);
  }

  private stopAutoPlay(): void {
    if (this.autoPlayTimer) {
      clearInterval(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
  }

  onRegister(): void {
    this.openRegisterModal.emit();
  }

  onExplore(): void {
    this.exploreRequested.emit();
  }
}
