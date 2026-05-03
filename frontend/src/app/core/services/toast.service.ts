import { Injectable, signal } from '@angular/core';
import { Toast } from '../models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);

  private add(type: Toast['type'], message: string, duration = 4000): void {
    const id = Date.now().toString();
    this.toasts.update((list) => [...list, { id, type, message, duration }]);
    setTimeout(() => this.remove(id), duration);
  }

  success(message: string, duration?: number): void { this.add('success', message, duration); }
  error(message: string, duration?: number): void { this.add('error', message, duration); }
  warning(message: string, duration?: number): void { this.add('warning', message, duration); }
  info(message: string, duration?: number): void { this.add('info', message, duration); }

  remove(id: string): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
