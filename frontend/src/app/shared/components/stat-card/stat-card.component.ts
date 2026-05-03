import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CurrencyFormatPipe } from '../../pipes/currency-format.pipe';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule, CurrencyFormatPipe],
  template: `
    <div class="stat-card" [class]="variant()">
      <div class="stat-top">
        <div class="stat-icon-wrap">
          <span class="icon">{{ icon() }}</span>
        </div>
        <span class="stat-label">{{ label() }}</span>
      </div>
      <div class="stat-value">
        <ng-container *ngIf="!isPercent()">{{ value() | currency2:0 }}</ng-container>
        <ng-container *ngIf="isPercent()">{{ value() | number:'1.0-0' }}%</ng-container>
      </div>
      <div class="stat-sub" *ngIf="sub()">
        <span class="icon stat-sub-icon" *ngIf="subIcon()">{{ subIcon() }}</span>
        {{ sub() }}
      </div>
    </div>
  `,
  styles: [`
    .stat-card {
      padding: 1.25rem 1.375rem;
      border-radius: var(--r-lg);
      border: 1px solid var(--border);
      background: var(--bg-card);
      backdrop-filter: blur(12px);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      transition: var(--t);
      position: relative;
      overflow: hidden;

      :host::before {
        content: '';
        position: absolute;
        top: 0; right: 0;
        width: 80px; height: 80px;
        border-radius: 50%;
        opacity: 0.06;
        transform: translate(20px, -20px);
      }

      :host:hover { border-color: var(--border-strong); transform: translateY(-2px); }
    }

    .stat-top {
      display: flex; align-items: center; justify-content: space-between;
    }

    .stat-icon-wrap {
      width: 36px; height: 36px;
      border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      .icon { font-size: 1.25rem; }
    }

    .stat-label {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-3);
    }

    .stat-value {
      font-size: 1.625rem;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      color: var(--text-1);
      line-height: 1.1;
    }

    .stat-sub {
      display: flex; align-items: center; gap: 0.3rem;
      font-size: 0.75rem; color: var(--text-3);
      .stat-sub-icon { font-size: 0.875rem; }
    }

    /* Variants */
    :host(.balance) {
      .stat-icon-wrap { background: var(--primary-subtle); .icon { color: var(--primary); } }
      :host::before { background: var(--primary); }
      .stat-value { color: var(--primary); }
    }
    :host(.income) {
      .stat-icon-wrap { background: var(--income-bg); .icon { color: var(--income); } }
      :host::before { background: var(--income); }
      .stat-value { color: var(--income); }
    }
    :host(.expense) {
      .stat-icon-wrap { background: var(--expense-bg); .icon { color: var(--expense); } }
      :host::before { background: var(--expense); }
      .stat-value { color: var(--expense); }
    }
    :host(.budget) {
      .stat-icon-wrap { background: var(--warning-bg); .icon { color: var(--warning); } }
      :host::before { background: var(--warning); }
      .stat-value { color: var(--warning); }
    }
  `],
})
export class StatCardComponent {
  label     = input<string>('');
  value     = input<number>(0);
  icon      = input<string>('');
  variant   = input<string>('balance');
  sub       = input<string>('');
  subIcon   = input<string>('');
  isPercent = input<boolean>(false);
}
