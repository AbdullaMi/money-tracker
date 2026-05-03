import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BudgetService } from '../../core/services/budget.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { BudgetStatus } from '../../core/models';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';
import { CustomSelectComponent, SelectOption } from '../../shared/components/custom-select/custom-select.component';

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyFormatPipe, CustomSelectComponent],
  template: `
    <div class="budget-page animate-in">
      <div class="page-header">
        <div><h1>Budget</h1><p>Set and track your monthly spending limit</p></div>
      </div>

      <div class="budget-layout">
        <!-- Status card -->
        <div class="card status-card">
          <div *ngIf="budgetStatus(); else noBudget">
            <!-- Circle progress -->
            <div class="circle-wrap">
              <svg class="circle-svg" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--bg-input)" stroke-width="10"/>
                <circle cx="60" cy="60" r="52" fill="none"
                        [attr.stroke]="progressColor()"
                        stroke-width="10"
                        stroke-linecap="round"
                        stroke-dasharray="326.7"
                        [attr.stroke-dashoffset]="dashOffset()"
                        transform="rotate(-90 60 60)"
                        style="transition:stroke-dashoffset 0.8s ease" />
              </svg>
              <div class="circle-center">
                <span class="pct-value">{{ budgetStatus()!.percentage || 0 | number:'1.0-0' }}%</span>
                <span class="pct-label">used</span>
              </div>
            </div>

            <div class="budget-stats">
              <div class="bstat">
                <span class="bstat-label">Spent</span>
                <span class="bstat-value text-expense">{{ budgetStatus()!.spent | currency2 }}</span>
              </div>
              <div class="bstat">
                <span class="bstat-label">Limit</span>
                <span class="bstat-value">{{ budgetStatus()!.budget!.limit_amount | currency2 }}</span>
              </div>
              <div class="bstat">
                <span class="bstat-label">Remaining</span>
                <span class="bstat-value" [class.text-expense]="budgetStatus()!.exceeded" [class.text-income]="!budgetStatus()!.exceeded">
                  {{ budgetStatus()!.remaining! | currency2 }}
                </span>
              </div>
            </div>

            <div class="exceed-alert" *ngIf="budgetStatus()!.exceeded">
              <span class="icon">warning</span>
              Budget exceeded by {{ (budgetStatus()!.spent - budgetStatus()!.budget!.limit_amount) | currency2 }}
            </div>

            <div class="progress-track" style="margin-top:1.25rem">
              <div class="progress-fill" [class]="progressClass()"
                   [style.width.%]="budgetStatus()!.percentage || 0"></div>
            </div>
          </div>

          <ng-template #noBudget>
            <div class="empty-state">
              <span class="icon">savings</span>
              <p>No budget set for this month</p>
              <span style="font-size:0.8rem;color:var(--text-3)">Use the form to set a limit</span>
            </div>
          </ng-template>
        </div>

        <!-- Set budget form -->
        <div class="card form-card">
          <h3 style="margin-bottom:1.5rem">
            {{ budgetStatus()?.budget ? 'Update Budget' : 'Set Budget' }} for {{ monthName() }} {{ year }}
          </h3>

          <!-- Premium Month Selector -->
          <div class="period-row" style="margin-bottom:1.25rem">
            <span class="period-label">Month</span>
            <app-custom-select style="flex:1;min-width:160px"
              [options]="monthOptions"
              [(ngModel)]="month"
              (ngModelChange)="load()">
            </app-custom-select>
          </div>

          <div class="form-group" style="margin-top:0.875rem">
            <label class="form-label">Monthly Limit (₹)</label>
            <div style="position:relative">
              <span style="position:absolute;left:0.875rem;top:50%;transform:translateY(-50%);font-weight:700;color:var(--text-2)">₹</span>
              <input class="form-input" type="number" [(ngModel)]="limitAmount"
                     min="1" step="100" placeholder="e.g. 25000"
                     style="padding-left:2rem;font-size:1.125rem;font-weight:700" />
            </div>
          </div>

          <div class="form-actions" style="margin-top:1.25rem;display:flex;gap:0.625rem">
            <button class="btn btn-primary" (click)="setBudget()" [disabled]="!limitAmount || saving()">
              <span class="icon">{{ budgetStatus()?.budget ? 'edit' : 'add' }}</span>
              {{ saving() ? 'Saving…' : (budgetStatus()?.budget ? 'Update' : 'Set Budget') }}
            </button>
            <button class="btn btn-danger" *ngIf="budgetStatus()?.budget" (click)="deleteBudget()">
              <span class="icon">delete_outline</span> Remove
            </button>
          </div>

          <div class="tips">
            <p class="tip-title">💡 Budgeting Tips</p>
            <ul>
              <li>Track daily to stay within limits</li>
              <li>Budget 50/30/20: needs/wants/savings</li>
              <li>Review and adjust monthly</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .budget-page { display: flex; flex-direction: column; gap: 1.5rem; }

    .budget-layout {
      display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;
      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .status-card, .form-card { display: flex; flex-direction: column; }

    /* Circle */
    .circle-wrap { position: relative; width: 160px; height: 160px; margin: 0 auto 1.5rem; }
    .circle-svg { width: 100%; height: 100%; }
    .circle-center {
      position: absolute; inset: 0;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .pct-value { font-size: 2rem; font-weight: 800; color: var(--text-1); line-height: 1; }
    .pct-label { font-size: 0.75rem; color: var(--text-3); font-weight: 600; text-transform: uppercase; }

    .budget-stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 0.75rem; text-align: center; }
    .bstat { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.875rem; background: var(--bg-input); border-radius: var(--r-sm); }
    .bstat-label { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-3); }
    .bstat-value { font-size: 1rem; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--text-1); }

    .exceed-alert {
      display: flex; align-items: center; gap: 0.5rem;
      margin-top: 1rem; padding: 0.75rem;
      background: var(--expense-bg); border: 1px solid var(--expense-border);
      border-radius: var(--r-sm); color: var(--expense); font-size: 0.875rem; font-weight: 600;
      .icon { font-size: 1.125rem; }
    }

    .tips {
      margin-top: 1.5rem; padding: 1rem; background: var(--bg-input);
      border-radius: var(--r-sm); border: 1px solid var(--border);
      .tip-title { font-size: 0.875rem; font-weight: 700; margin-bottom: 0.625rem; }
      ul { padding-left: 1.25rem; display: flex; flex-direction: column; gap: 0.375rem; }
      li { font-size: 0.825rem; color: var(--text-2); }
    }
  `],
})
export class BudgetComponent implements OnInit {
  private budgetService = inject(BudgetService);
  private toast = inject(ToastService);
  private confirmService = inject(ConfirmService);

  budgetStatus = signal<BudgetStatus | null>(null);
  saving = signal(false);

  now = new Date();
  month = this.now.getMonth() + 1;
  year = this.now.getFullYear();
  limitAmount: number | null = null;

  months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  monthOptions: SelectOption[] = this.months.map((m, i) => ({ value: i + 1, label: m }));

  monthName = () => this.months[+this.month - 1];

  ngOnInit(): void { this.load(); }

  load(): void {
    this.budgetService.get(this.month, this.year).subscribe(res => {
      if (res.success && res.data) {
        this.budgetStatus.set(res.data);
        this.limitAmount = res.data.budget?.limit_amount || null;
      }
    });
  }

  progressClass(): string {
    const p = this.budgetStatus()?.percentage || 0;
    if (p >= 100) return 'danger';
    if (p >= 75) return 'warning';
    return 'safe';
  }

  progressColor(): string {
    const p = this.budgetStatus()?.percentage || 0;
    if (p >= 100) return '#f43f5e';
    if (p >= 75) return '#f59e0b';
    return '#10b981';
  }

  dashOffset(): number {
    const circumference = 326.7;
    const p = Math.min(this.budgetStatus()?.percentage || 0, 100);
    return circumference - (p / 100) * circumference;
  }

  setBudget(): void {
    if (!this.limitAmount) return;
    this.saving.set(true);
    const req$ = this.budgetService.set(this.month, this.year, this.limitAmount);
    req$.subscribe({
      next: (res: any) => {
        if (res.success) { this.toast.success('Budget saved!'); this.load(); }
        else this.toast.error(res.error || 'Failed');
        this.saving.set(false);
      },
      error: () => { this.toast.error('Failed to save budget'); this.saving.set(false); },
    });
  }

  async deleteBudget(): Promise<void> {
    const id = this.budgetStatus()?.budget?.id;
    if (!id) return;
    
    const confirmed = await this.confirmService.confirm({
      title: 'Remove Budget',
      message: 'Are you sure you want to remove the budget for this month?',
      confirmText: 'Remove',
      isDestructive: true
    });
    
    if (!confirmed) return;
    
    this.budgetService.delete(id).subscribe(res => {
      if (res.success) { this.toast.success('Budget removed'); this.limitAmount = null; this.load(); }
    });
  }
}
