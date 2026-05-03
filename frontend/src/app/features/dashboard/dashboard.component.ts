import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables } from 'chart.js';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { ReportService } from '../../core/services/report.service';
import { TransactionService } from '../../core/services/transaction.service';
import { BudgetService } from '../../core/services/budget.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardSummary, Transaction, BudgetStatus } from '../../core/models';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';
import { FormsModule } from '@angular/forms';
import { CustomSelectComponent, SelectOption } from '../../shared/components/custom-select/custom-select.component';
import { AccountService } from '../../core/services/account.service';
import { ToastService } from '../../core/services/toast.service';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NgChartsModule, StatCardComponent, CurrencyFormatPipe, CustomSelectComponent],
  template: `
    <div class="dashboard animate-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h1>{{ greeting() }}, {{ firstName() }} 👋</h1>
          <p>Here's your financial overview for this month.</p>
        </div>
        <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; justify-content: flex-end;">
          <app-custom-select 
            [options]="accountOptions()" 
            [(ngModel)]="selectedAccount" 
            (ngModelChange)="onAccountChange()"
            style="min-width: 180px;">
          </app-custom-select>
          <a class="btn btn-primary" routerLink="/transactions">
            <span class="icon">add</span> Add Transaction
          </a>
        </div>
      </div>

      <!-- Stat cards -->
      <div class="stats-grid" *ngIf="!loading() && summary(); else skeletonCards">
        <app-stat-card label="Total Balance" icon="account_balance_wallet" variant="balance"
          [value]="summary()!.balance" sub="Available" subIcon="account_balance_wallet" />
        <app-stat-card label="Income" icon="trending_up" variant="income"
          [value]="summary()!.income" sub="This month" subIcon="calendar_today" />
        <app-stat-card label="Expenses" icon="trending_down" variant="expense"
          [value]="summary()!.expenses" sub="This month" subIcon="calendar_today" />
        <app-stat-card label="Budget Used" icon="savings" variant="budget"
          [value]="budgetStatus()?.percentage || 0" [isPercent]="true"
          [sub]="budgetStatus()?.exceeded ? '⚠️ Budget exceeded!' : (budgetStatus()?.budget ? 'of ' + (budgetStatus()!.budget!.limit_amount | currency2) + ' limit' : 'No budget set')"
          subIcon="savings" />
      </div>
      <ng-template #skeletonCards>
        <div class="stats-grid">
          <div class="card skeleton" style="height:120px" *ngFor="let i of [1,2,3,4]"></div>
        </div>
      </ng-template>

      <!-- Charts + Recent -->
      <div class="dash-grid">
        <!-- Chart -->
        <div class="card chart-card">
          <div class="card-hd">
            <h3>Monthly Overview</h3>
            <span class="text-secondary" style="font-size:0.8rem">Last 6 months</span>
          </div>
          <div class="chart-area">
            <canvas baseChart [data]="barChartData" [options]="barChartOptions" type="bar"></canvas>
          </div>
        </div>

        <!-- Recent Transactions -->
        <div class="card recent-card">
          <div class="card-hd">
            <h3>Recent Transactions</h3>
            <a class="btn btn-ghost btn-sm" routerLink="/transactions">View all</a>
          </div>
          <div class="recent-list" *ngIf="recentTransactions().length; else noTx">
            <div *ngFor="let t of recentTransactions()" class="recent-item">
              <div class="tx-ico" [class]="t.type">
                {{ t.categories?.icon || (t.type === 'income' ? '💰' : '💸') }}
              </div>
              <div class="tx-meta">
                <span class="tx-note">{{ t.note || t.categories?.name || 'Transaction' }}</span>
                <span class="tx-date">{{ t.date | date:'MMM d, y' }}</span>
              </div>
              <span class="tx-amount" [class]="t.type">
                {{ t.type === 'income' ? '+' : '−' }}{{ t.amount | currency2 }}
              </span>
            </div>
          </div>
          <ng-template #noTx>
            <div class="empty-state">
              <span class="icon">receipt_long</span>
              <p>No transactions yet</p>
              <a class="btn btn-secondary btn-sm" routerLink="/transactions">Add your first</a>
            </div>
          </ng-template>
        </div>
      </div>

      <!-- Budget bar -->
      <div class="card" *ngIf="budgetStatus()?.budget">
        <div class="card-hd">
          <h3>Monthly Budget</h3>
          <a class="btn btn-ghost btn-sm" routerLink="/budget">Manage</a>
        </div>
        <div class="budget-info">
          <span>Spent: <strong>{{ budgetStatus()!.spent | currency2 }}</strong></span>
          <span>Limit: <strong>{{ budgetStatus()!.budget!.limit_amount | currency2 }}</strong></span>
          <span>Remaining: <strong [class.text-expense]="budgetStatus()!.exceeded">
            {{ budgetStatus()!.remaining! | currency2 }}
          </strong></span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" [class]="progressClass()"
               [style.width.%]="budgetStatus()!.percentage || 0"></div>
        </div>
        <p class="budget-alert" *ngIf="budgetStatus()!.exceeded">
          <span class="icon">warning</span>
          Budget exceeded by {{ (budgetStatus()!.spent - budgetStatus()!.budget!.limit_amount) | currency2 }}
        </p>
      </div>
    </div>

    <!-- Onboarding Modal -->
    <div class="modal-overlay onboarding-overlay" *ngIf="showOnboarding()">
      <div class="modal-box onboarding-box animate-scale">
        <div class="onboarding-header">
          <div class="brand-mini">
            <div class="brand-mark-sm">₹</div>
            <span>Welcome to MoneyTrack</span>
          </div>
          <div class="step-indicator">
            <div class="step-dot" [class.active]="onboardingStep() === 1"></div>
            <div class="step-dot" [class.active]="onboardingStep() === 2"></div>
          </div>
        </div>

        <!-- Step 1: Main Account -->
        <div *ngIf="onboardingStep() === 1" class="onboarding-content animate-in">
          <h2>Let's set up your first account</h2>
          <p>This is usually your primary bank account or digital wallet where you keep most of your money.</p>
          
          <div class="form-group mt-6">
            <label class="form-label">Account Name</label>
            <input class="form-input" [(ngModel)]="onboardingData.bank.name" placeholder="e.g. HDFC Bank, ICICI, PayTM" />
          </div>

          <div class="grid-2 mt-4">
            <div class="form-group">
              <label class="form-label">Type</label>
              <select class="form-select" [(ngModel)]="onboardingData.bank.type">
                <option value="bank">Bank Account</option>
                <option value="wallet">Digital Wallet</option>
                <option value="savings">Savings Account</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Current Balance (₹)</label>
              <input class="form-input" type="number" [(ngModel)]="onboardingData.bank.balance" />
            </div>
          </div>

          <button class="btn btn-primary btn-lg w-full mt-8" (click)="nextOnboardingStep()" [disabled]="!onboardingData.bank.name">
            Next: Add Cash Balance <span class="icon">arrow_forward</span>
          </button>
        </div>

        <!-- Step 2: Cash -->
        <div *ngIf="onboardingStep() === 2" class="onboarding-content animate-in">
          <h2>Do you have physical cash?</h2>
          <p>Tracking physical cash helps you get a 100% accurate picture of your net worth.</p>

          <div class="cash-card mt-6">
            <div class="cash-icon">💸</div>
            <div class="form-group flex-1">
              <label class="form-label">Amount in Hand (₹)</label>
              <input class="form-input" type="number" [(ngModel)]="onboardingData.cash.balance" />
            </div>
          </div>

          <div class="mt-8 flex gap-4">
            <button class="btn btn-ghost" (click)="onboardingStep.set(1)">Back</button>
            <button class="btn btn-primary btn-lg flex-1" (click)="completeOnboarding()" [disabled]="savingOnboarding()">
              {{ savingOnboarding() ? 'Setting up...' : 'Start Tracking' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { display: flex; flex-direction: column; gap: 1.5rem; }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      @media (max-width: 1100px) { grid-template-columns: repeat(2, 1fr); }
      @media (max-width: 500px) { grid-template-columns: 1fr; }
    }

    .dash-grid {
      display: grid;
      grid-template-columns: 3fr 2fr;
      gap: 1.5rem;
      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .card-hd {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 1.25rem;
    }

    .chart-area { position: relative; height: 240px; }

    .recent-list { display: flex; flex-direction: column; gap: 0.625rem; }
    .recent-item {
      display: flex; align-items: center; gap: 0.875rem;
      padding: 0.75rem;
      border-radius: var(--r-sm);
      background: var(--bg-input);
      transition: var(--t);
      &:hover { background: var(--bg-card-hover); }
    }

    .tx-ico {
      width: 40px; height: 40px;
      border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.25rem;
      flex-shrink: 0;
      &.income { background: var(--income-bg); }
      &.expense { background: var(--expense-bg); }
    }

    .tx-meta { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .tx-note { font-size: 0.875rem; font-weight: 600; color: var(--text-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tx-date { font-size: 0.72rem; color: var(--text-3); }

    .tx-amount {
      font-size: 0.9rem; font-weight: 700; font-variant-numeric: tabular-nums; flex-shrink: 0;
      &.income { color: var(--income); }
      &.expense { color: var(--expense); }
    }

    .budget-info {
      display: flex; gap: 2rem; margin-bottom: 0.875rem; flex-wrap: wrap;
      span { font-size: 0.875rem; color: var(--text-2); }
      strong { color: var(--text-1); }
    }

    .budget-alert {
      display: flex; align-items: center; gap: 0.375rem;
      margin-top: 0.75rem; color: var(--expense);
      font-size: 0.875rem; font-weight: 600;
      .icon { font-size: 1.125rem; }
    }

    .text-expense { color: var(--expense) !important; }
    .text-secondary { color: var(--text-2); }

    /* Onboarding */
    .onboarding-overlay { background: rgba(0,0,0,0.9); backdrop-filter: blur(8px); }
    .onboarding-box { max-width: 500px; padding: 2.5rem; border: 1px solid rgba(245,197,24,0.2); }
    .onboarding-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
    .brand-mini { display: flex; align-items: center; gap: 0.5rem; color: var(--text-2); font-size: 0.85rem; font-weight: 600; }
    .brand-mark-sm { width: 24px; height: 24px; background: var(--primary); color: #000; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 0.75rem; }
    
    .step-indicator { display: flex; gap: 0.5rem; }
    .step-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--bg-input); transition: var(--t); }
    .step-dot.active { background: var(--primary); transform: scale(1.2); }

    .onboarding-content h2 { font-size: 1.75rem; font-weight: 800; color: var(--text-1); margin-bottom: 0.75rem; line-height: 1.2; }
    .onboarding-content p { color: var(--text-2); font-size: 1rem; line-height: 1.5; }

    .cash-card { display: flex; align-items: center; gap: 1.5rem; background: var(--bg-input); padding: 1.5rem; border-radius: var(--r-md); border: 1px solid var(--border); }
    .cash-icon { font-size: 2.5rem; }

    .mt-6 { margin-top: 1.5rem; }
    .mt-8 { margin-top: 2rem; }
    .w-full { width: 100%; justify-content: center; }
    .flex-1 { flex: 1; }
  `],
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  private reportService = inject(ReportService);
  private transactionService = inject(TransactionService);
  private budgetService = inject(BudgetService);
  private accountService = inject(AccountService);

  selectedAccount = '';
  accountOptions = signal<SelectOption[]>([{ value: '', label: 'All Accounts' }]);

  loading = signal(true);
  error = signal<string | null>(null);

  summary = signal<DashboardSummary | null>(null);
  recentTransactions = signal<Transaction[]>([]);
  budgetStatus = signal<BudgetStatus | null>(null);

  // Onboarding
  showOnboarding = signal(false);
  onboardingStep = signal(1);
  savingOnboarding = signal(false);
  onboardingData = {
    bank: { name: '', type: 'bank', balance: 0 },
    cash: { balance: 0 }
  };

  barChartData: any = { labels: [], datasets: [] };
  barChartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { color: '#94a3b8', font: { family: 'Inter' } } } },
    scales: {
      y: { beginAtZero: true, ticks: { color: '#64748b' }, grid: { color: 'rgba(148,163,184,0.08)' } },
      x: { ticks: { color: '#64748b' }, grid: { display: false } },
    },
  };

  firstName = () => (this.auth.currentUser()?.full_name || 'there').split(' ')[0];

  private toast = inject(ToastService);

  greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  progressClass(): string {
    const p = this.budgetStatus()?.percentage || 0;
    if (p >= 100) return 'danger';
    if (p >= 75) return 'warning';
    return 'safe';
  }

  ngOnInit(): void {
    this.loadAccounts();
    this.loadData();
  }

  loadAccounts(): void {
    console.log('Loading accounts...');
    this.accountService.getAll().subscribe({
      next: (res) => {
        console.log('Accounts response:', res);
        if (res.success && res.data) {
          if (res.data.length === 0) {
            console.log('No accounts found, showing onboarding');
            this.showOnboarding.set(true);
          }
          const opts: SelectOption[] = [{ value: '', label: 'All Accounts' }];
          res.data.forEach(a => opts.push({ value: a.id, label: `${a.icon} ${a.name}` }));
          this.accountOptions.set(opts);
        }
      },
      error: (err) => {
        console.error('Failed to load accounts:', err);
        this.toast.error('Failed to load accounts');
      }
    });
  }

  nextOnboardingStep() {
    this.onboardingStep.set(2);
  }

  completeOnboarding() {
    this.savingOnboarding.set(true);
    
    // 1. Create Bank Account
    const bankAcc = {
      name: this.onboardingData.bank.name,
      type: this.onboardingData.bank.type,
      initial_balance: this.onboardingData.bank.balance,
      icon: this.onboardingData.bank.type === 'bank' ? '🏦' : '📱',
      color: '#f5c518'
    };

    this.accountService.create(bankAcc as any).subscribe(res1 => {
      if (res1.success) {
        // 2. Create Cash Account (even if 0, good to have)
        const cashAcc = {
          name: 'Cash',
          type: 'cash',
          initial_balance: this.onboardingData.cash.balance,
          icon: '💸',
          color: '#10b981'
        };

        this.accountService.create(cashAcc as any).subscribe(res2 => {
          this.savingOnboarding.set(false);
          this.showOnboarding.set(false);
          this.toast.success('Your workspace is ready!');
          this.loadAccounts();
          this.loadData();
        });
      } else {
        this.savingOnboarding.set(false);
        this.toast.error('Failed to set up accounts');
      }
    });
  }

  onAccountChange(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);
    
    // We use forkJoin or just multiple calls. 
    // For simplicity, we just trigger them and let signals handle UI.
    this.loadSummary();
    this.loadRecent();
    this.loadBudget();
    this.loadChart();
  }

  loadSummary(): void {
    const acc = this.selectedAccount || undefined;
    this.reportService.getDashboardSummary(acc).subscribe({
      next: res => {
        if (res.success && res.data) this.summary.set(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load summary');
        this.loading.set(false);
      }
    });
  }

  loadRecent(): void {
    const acc = this.selectedAccount || undefined;
    this.transactionService.getRecent(acc).subscribe(res => {
      if (res.success && res.data) this.recentTransactions.set(res.data);
    });
  }

  loadBudget(): void {
    const now = new Date();
    const acc = this.selectedAccount || undefined;
    this.budgetService.get(now.getMonth() + 1, now.getFullYear(), acc).subscribe(res => {
      if (res.success && res.data) this.budgetStatus.set(res.data);
    });
  }

  loadChart(): void {
    const now = new Date();
    const acc = this.selectedAccount || undefined;
    this.reportService.getYearly(now.getFullYear(), acc).subscribe(res => {
      if (res.success && res.data) {
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const data = res.data.monthlyBreakdown.slice(0, now.getMonth() + 1);
        this.barChartData = {
          labels: months.slice(0, data.length),
          datasets: [
            { label: 'Income', data: data.map(m => m.income), backgroundColor: 'rgba(16,185,129,0.6)', borderColor: '#10b981', borderWidth: 1, borderRadius: 6 },
            { label: 'Expenses', data: data.map(m => m.expenses), backgroundColor: 'rgba(244,63,94,0.6)', borderColor: '#f43f5e', borderWidth: 1, borderRadius: 6 },
          ],
        };
      }
    });
  }
}
