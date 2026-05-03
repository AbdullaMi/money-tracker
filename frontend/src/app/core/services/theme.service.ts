import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  constructor() {
    // Always dark
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.removeItem('mt_theme');
  }
}
