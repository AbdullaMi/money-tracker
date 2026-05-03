import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-themed-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-overlay" *ngIf="confirmService.config() as config">
      <div class="modal confirm-modal animate-scale">
        <div class="confirm-header">
          <div class="confirm-icon" [class.destructive]="config.isDestructive">
            <span class="icon">{{ config.isDestructive ? 'warning' : 'help_outline' }}</span>
          </div>
          <h3>{{ config.title }}</h3>
        </div>
        
        <div class="confirm-body">
          <p>{{ config.message }}</p>
        </div>
        
        <div class="confirm-actions">
          <button class="btn btn-secondary" (click)="confirmService.respond(false)">
            {{ config.cancelText || 'Cancel' }}
          </button>
          <button class="btn" 
                  [class.btn-primary]="!config.isDestructive"
                  [class.btn-danger]="config.isDestructive"
                  (click)="confirmService.respond(true)">
            {{ config.confirmText || 'Confirm' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .confirm-modal {
      width: 400px;
      max-width: 90vw;
      border-radius: var(--r-lg);
      overflow: hidden;
      box-shadow: var(--shadow-xl), 0 10px 40px rgba(0,0,0,0.5);
      background: var(--bg-surface);
    }
    
    .confirm-header {
      padding: 1.5rem 1.5rem 0.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 1rem;
      
      h3 { font-size: 1.25rem; font-weight: 700; color: var(--text-1); margin: 0; }
    }
    
    .confirm-icon {
      width: 48px; height: 48px;
      border-radius: 50%;
      background: var(--bg-input);
      display: flex; align-items: center; justify-content: center;
      color: var(--text-2);
      .icon { font-size: 1.75rem; }
      
      &.destructive {
        background: var(--expense-bg);
        color: var(--expense);
      }
    }
    
    .confirm-body {
      padding: 0.5rem 1.5rem 1.5rem;
      text-align: center;
      p { color: var(--text-2); font-size: 0.95rem; line-height: 1.5; margin: 0; }
    }
    
    .confirm-actions {
      display: flex;
      gap: 0.75rem;
      padding: 1.25rem 1.5rem;
      background: var(--bg-input);
      border-top: 1px solid var(--border);
      
      button { flex: 1; justify-content: center; }
    }

    .btn-danger {
      background: var(--expense);
      color: #fff;
      &:hover { background: #e03e54; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(255,69,96,0.3); }
    }
  `]
})
export class ThemedDialogComponent {
  confirmService = inject(ConfirmService);
}
