import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container">
      <div *ngFor="let toast of toastService.toasts(); trackBy: trackById"
           class="toast animate-slide-right"
           [class]="toast.type">
        <span class="icon toast-icon">{{ icons[toast.type] }}</span>
        <span class="toast-message">{{ toast.message }}</span>
        <button class="btn btn-icon btn-ghost toast-close" (click)="toastService.remove(toast.id)">
          <span class="icon">close</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 0.625rem;
      pointer-events: none;
    }

    .toast {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.875rem 1rem;
      border-radius: var(--r);
      min-width: 280px;
      max-width: 400px;
      box-shadow: var(--shadow-lg), 0 4px 20px rgba(0,0,0,0.5);
      pointer-events: all;
      font-size: 0.9rem;
      font-family: var(--font);
      font-weight: 500;
      border-left: 4px solid;

      &.success {
        background: var(--bg-surface);
        border-left-color: var(--income);
        .toast-icon { color: var(--income); }
      }
      &.error {
        background: var(--bg-surface);
        border-left-color: var(--expense);
        .toast-icon { color: var(--expense); }
      }
      &.warning {
        background: var(--bg-surface);
        border-left-color: #f59e0b;
        .toast-icon { color: #f59e0b; }
      }
      &.info {
        background: var(--bg-surface);
        border-left-color: #3b82f6;
        .toast-icon { color: #3b82f6; }
      }
    }

    .toast-message { flex: 1; color: var(--text-1); }
    .toast-close { margin: -0.5rem; color: var(--text-3); font-size: 1.25rem; }
    .toast-close:hover { color: var(--text-1); }
    .toast-icon { font-size: 1.25rem; flex-shrink: 0; }
  `],
})
export class ToastComponent {
  toastService = inject(ToastService);
  icons: Record<string, string> = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info',
  };
  trackById(_: number, t: { id: string }) { return t.id; }
}
