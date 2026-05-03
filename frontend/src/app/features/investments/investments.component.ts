import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InvestmentService } from '../../core/services/investment.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Investment } from '../../core/models';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';

@Component({
  selector: 'app-investments',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyFormatPipe],
  template: `
    <div class="investments-page animate-in">
      <div class="page-header">
        <div>
          <h1>Investments</h1>
          <p>Track your portfolio and watch your wealth grow</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-primary" (click)="openModal()">
            <span class="icon">add</span> Add Investment
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading()">
        <div class="card skeleton" style="height:120px; margin-bottom:1.5rem"></div>
        <div class="card skeleton" style="height:300px"></div>
      </div>

      <!-- Content -->
      <div *ngIf="!loading()">
        <!-- Summary Strip -->
        <div class="card summary-card" *ngIf="summary()">
          <div class="sum-block">
            <div class="sum-label">Total Invested</div>
            <div class="sum-value">{{ summary()?.totalInvested | currency2:0 }}</div>
          </div>
          <div class="sum-block">
            <div class="sum-label">Current Value</div>
            <div class="sum-value gold-text">{{ summary()?.totalCurrentValue | currency2:0 }}</div>
          </div>
          <div class="sum-block">
            <div class="sum-label">Overall Return</div>
            <div class="sum-value" [class.text-income]="summary()!.totalGainLoss >= 0" [class.text-expense]="summary()!.totalGainLoss < 0">
              {{ summary()!.totalGainLoss >= 0 ? '+' : '' }}{{ summary()?.totalGainLoss | currency2:0 }}
              <span style="font-size:1rem; opacity:0.8">({{ summary()!.gainLossPct | number:'1.2-2' }}%)</span>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div class="card empty-state" *ngIf="investments().length === 0" style="margin-top:1.5rem">
          <span class="icon">trending_up</span>
          <p>You haven't added any investments yet.</p>
          <button class="btn btn-primary mt-4" (click)="openModal()">Start Tracking</button>
        </div>

        <!-- List -->
        <div class="card" *ngIf="investments().length > 0" style="margin-top:1.5rem; padding:0; overflow:hidden">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name / Type</th>
                <th class="text-right">Invested</th>
                <th class="text-right">Current Value</th>
                <th class="text-right">Gain / Loss</th>
                <th class="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let inv of investments()">
                <td>
                  <div style="font-weight:700; color:var(--text-1)">{{ inv.name }}</div>
                  <div style="font-size:0.75rem; color:var(--text-3); text-transform:uppercase; margin-top:2px">
                    {{ inv.type.replace('_', ' ') }}
                  </div>
                </td>
                <td class="text-right">{{ inv.invested_amount | currency2:0 }}</td>
                <td class="text-right bold">
                  {{ inv.current_value | currency2:0 }}
                  <div style="font-size:0.7rem; color:var(--text-3); font-weight:normal; margin-top:2px">
                    Updated {{ inv.last_updated | date:'MMM d' }}
                  </div>
                </td>
                <td class="text-right">
                  <span class="badge" [class.income]="(inv.current_value - inv.invested_amount) >= 0" [class.expense]="(inv.current_value - inv.invested_amount) < 0">
                    {{ ((inv.current_value - inv.invested_amount) / inv.invested_amount * 100) | number:'1.1-1' }}%
                  </span>
                </td>
                <td class="text-center">
                  <button class="btn btn-icon btn-ghost btn-sm" title="Update Value" (click)="openQuickUpdate(inv)">
                    <span class="icon text-gold">update</span>
                  </button>
                  <button class="btn btn-icon btn-ghost btn-sm" title="Edit details" (click)="openModal(inv)">
                    <span class="icon">edit</span>
                  </button>
                  <button class="btn btn-icon btn-ghost btn-sm text-expense" (click)="deleteInvestment(inv.id)">
                    <span class="icon">delete</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <div class="modal-overlay" *ngIf="showModal()">
      <div class="modal-box" style="max-width:500px">
        <h2 style="margin-bottom:1.5rem">{{ editingId() ? 'Edit Investment' : 'Add Investment' }}</h2>

        <div class="grid-2" style="margin-bottom:1rem; display:grid; grid-template-columns:1fr 1fr; gap:1rem">
          <div class="form-group">
            <label class="form-label">Name / Symbol</label>
            <input class="form-input" [(ngModel)]="formData.name" placeholder="e.g. AAPL, Nifty 50" />
          </div>
          <div class="form-group">
            <label class="form-label">Asset Type</label>
            <select class="form-select" [(ngModel)]="formData.type">
              <option value="stocks">Stocks / Equity</option>
              <option value="mutual_fund">Mutual Fund</option>
              <option value="sip">SIP</option>
              <option value="fd">Fixed Deposit</option>
              <option value="crypto">Cryptocurrency</option>
              <option value="gold">Gold</option>
              <option value="ppf">PPF / Provident Fund</option>
              <option value="real_estate">Real Estate</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:1rem; display:grid; grid-template-columns:1fr 1fr; gap:1rem">
          <div class="form-group">
            <label class="form-label">Total Invested (₹)</label>
            <input class="form-input" type="number" [(ngModel)]="formData.invested_amount" />
          </div>
          <div class="form-group">
            <label class="form-label">Current Value (₹)</label>
            <input class="form-input" type="number" [(ngModel)]="formData.current_value" />
          </div>
        </div>

        <div class="form-group" style="margin-bottom:1.5rem">
          <label class="form-label">Notes (Optional)</label>
          <textarea class="form-textarea" [(ngModel)]="formData.notes" placeholder="e.g. Long term hold"></textarea>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:0.75rem">
          <button class="btn btn-ghost" (click)="closeModal()">Cancel</button>
          <button class="btn btn-primary" (click)="saveInvestment()" [disabled]="saving()">
            {{ saving() ? 'Saving...' : 'Save Investment' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Quick Update Value Modal -->
    <div class="modal-overlay" *ngIf="showQuickUpdate()">
      <div class="modal-box" style="max-width:380px; text-align:center">
        <h3 style="margin-bottom:0.5rem">Update Current Value</h3>
        <p style="color:var(--text-2); font-size:0.875rem; margin-bottom:1.5rem">{{ quickUpdateInv()?.name }}</p>

        <div class="form-group" style="text-align:left; margin-bottom:1.5rem">
          <label class="form-label">New Current Value (₹)</label>
          <input class="form-input" type="number" [(ngModel)]="quickUpdateValue" style="font-size:1.5rem; font-weight:700; height:60px; text-align:center" />
        </div>

        <div style="display:flex; justify-content:center; gap:0.75rem">
          <button class="btn btn-ghost" (click)="showQuickUpdate.set(false)">Cancel</button>
          <button class="btn btn-primary" (click)="submitQuickUpdate()" [disabled]="saving() || quickUpdateValue === null">
            {{ saving() ? 'Updating...' : 'Update Value' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .summary-card {
      display: flex; justify-content: space-between;
      padding: 1.5rem 2rem; background: var(--bg-input); border-color: var(--border-strong);
    }
    .sum-block { display: flex; flex-direction: column; gap: 0.25rem; }
    .sum-label { font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-3); }
    .sum-value { font-size: 2rem; font-weight: 800; line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--text-1); }
    .mt-4 { margin-top: 1rem; }
    @media (max-width: 768px) { .summary-card { flex-direction: column; gap: 1.5rem; text-align: center; } }
  `]
})
export class InvestmentsComponent implements OnInit {
  private investmentService = inject(InvestmentService);
  private toast = inject(ToastService);
  private confirmService = inject(ConfirmService);

  investments = signal<Investment[]>([]);
  summary = signal<any>(null);
  loading = signal(true);
  saving = signal(false);

  showModal = signal(false);
  editingId = signal<string | null>(null);
  formData = { name: '', type: 'stocks', invested_amount: 0, current_value: 0, start_date: '', notes: '' };

  showQuickUpdate = signal(false);
  quickUpdateInv = signal<Investment | null>(null);
  quickUpdateValue: number | null = null;

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.investmentService.getAll().subscribe({
      next: (res) => {
        if (res.success) {
          this.investments.set(res.data!.investments);
          this.summary.set(res.data!.summary);
        }
        this.loading.set(false);
      },
      error: () => { this.toast.error('Failed to load investments'); this.loading.set(false); }
    });
  }

  openModal(inv?: Investment) {
    if (inv) {
      this.editingId.set(inv.id);
      this.formData = { name: inv.name, type: inv.type, invested_amount: Number(inv.invested_amount), current_value: Number(inv.current_value), start_date: inv.start_date || '', notes: inv.notes || '' };
    } else {
      this.editingId.set(null);
      this.formData = { name: '', type: 'stocks', invested_amount: 0, current_value: 0, start_date: '', notes: '' };
    }
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  saveInvestment() {
    if (!this.formData.name) return this.toast.error('Name is required');
    if (this.formData.invested_amount < 0) return this.toast.error('Invested amount cannot be negative');

    this.saving.set(true);
    const req$ = this.editingId()
      ? this.investmentService.update(this.editingId()!, this.formData as any)
      : this.investmentService.create(this.formData as any);

    req$.subscribe({
      next: (res) => {
        if (res.success) { this.toast.success('Investment saved'); this.load(); this.closeModal(); }
        else this.toast.error(res.error || 'Failed to save');
        this.saving.set(false);
      },
      error: () => { this.toast.error('Failed to save investment'); this.saving.set(false); }
    });
  }

  openQuickUpdate(inv: Investment) {
    this.quickUpdateInv.set(inv);
    this.quickUpdateValue = Number(inv.current_value);
    this.showQuickUpdate.set(true);
  }

  submitQuickUpdate() {
    if (!this.quickUpdateInv() || this.quickUpdateValue === null) return;
    this.saving.set(true);
    this.investmentService.update(this.quickUpdateInv()!.id, { current_value: this.quickUpdateValue }).subscribe({
      next: (res) => {
        if (res.success) { this.toast.success('Value updated'); this.load(); this.showQuickUpdate.set(false); }
        else this.toast.error(res.error || 'Failed to update');
        this.saving.set(false);
      },
      error: () => { this.toast.error('Failed to update value'); this.saving.set(false); }
    });
  }

  async deleteInvestment(id: string) {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Investment', message: 'Are you sure you want to delete this investment?', confirmText: 'Delete', isDestructive: true
    });
    if (!confirmed) return;

    this.investmentService.delete(id).subscribe({
      next: (res) => { if (res.success) { this.toast.success('Investment deleted'); this.load(); } },
      error: () => this.toast.error('Failed to delete investment')
    });
  }
}
