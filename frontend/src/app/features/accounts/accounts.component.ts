import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AccountService } from '../../core/services/account.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Account } from '../../core/models';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';
import { CustomSelectComponent } from '../../shared/components/custom-select/custom-select.component';

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyFormatPipe, CustomSelectComponent],
  template: `
    <div class="accounts-page animate-in">
      <div class="page-header">
        <div>
          <h1>Accounts</h1>
          <p>Manage your bank accounts, wallets, and cash</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-primary" (click)="openModal()">
            <span class="icon">add</span> Add Account
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div class="grid" *ngIf="loading()">
        <div class="card skeleton" style="height:140px" *ngFor="let i of [1,2,3]"></div>
      </div>

      <!-- Empty State -->
      <div class="card empty-state" *ngIf="!loading() && accounts().length === 0">
        <span class="icon">account_balance_wallet</span>
        <p>No accounts added yet.</p>
        <button class="btn btn-primary mt-4" (click)="openModal()">Add Your First Account</button>
      </div>

      <!-- Accounts Grid -->
      <div class="grid" *ngIf="!loading() && accounts().length > 0">
        <div class="card account-card" *ngFor="let acc of accounts()" [style.border-left-color]="acc.color">
          <div class="acc-top">
            <div class="acc-icon" [style.background]="acc.color + '20'" [style.color]="acc.color">
              {{ acc.icon }}
            </div>
            <div class="acc-actions">
              <button class="btn btn-icon btn-ghost btn-sm" (click)="openModal(acc)"><span class="icon">edit</span></button>
              <button class="btn btn-icon btn-ghost btn-sm text-expense" (click)="deleteAccount(acc.id)"><span class="icon">delete</span></button>
            </div>
          </div>
          <div class="acc-info">
            <div class="acc-name">{{ acc.name }}</div>
            <div class="badge" style="width:fit-content; margin-top:0.25rem">{{ acc.type.replace('_', ' ') }}</div>
          </div>
          <div class="acc-balance" [class.text-expense]="acc.balance! < 0">
            {{ acc.balance! | currency2 }}
          </div>
        </div>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <div class="modal-overlay" *ngIf="showModal()">
      <div class="modal-box" style="max-width:480px">
        <h2 style="margin-bottom:1.5rem">{{ editingId() ? 'Edit Account' : 'Add Account' }}</h2>

        <div class="form-group" style="margin-bottom:1rem">
          <label class="form-label">Account Name</label>
          <input class="form-input" [(ngModel)]="formData.name" placeholder="e.g. HDFC Bank, PayTM, Cash" />
        </div>

        <div class="grid-2" style="margin-bottom:1rem; display:grid; grid-template-columns:1fr 1fr; gap:1rem">
          <div class="form-group">
            <label class="form-label">Type</label>
            <select class="form-select" [(ngModel)]="formData.type">
              <option value="bank">Bank</option>
              <option value="cash">Cash</option>
              <option value="wallet">Wallet</option>
              <option value="credit_card">Credit Card</option>
              <option value="savings">Savings</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Initial Balance (₹)</label>
            <input class="form-input" type="number" [(ngModel)]="formData.initial_balance" />
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:1.5rem; display:grid; grid-template-columns:1fr 1fr; gap:1rem">
          <div class="form-group">
            <label class="form-label">Icon (Emoji)</label>
            <input class="form-input" [(ngModel)]="formData.icon" placeholder="🏦" />
          </div>
          <div class="form-group">
            <label class="form-label">Color Theme</label>
            <input type="color" class="form-input" [(ngModel)]="formData.color" style="height:48px; padding:0.25rem" />
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:0.75rem">
          <button class="btn btn-ghost" (click)="closeModal()">Cancel</button>
          <button class="btn btn-primary" (click)="saveAccount()" [disabled]="saving()">
            {{ saving() ? 'Saving...' : 'Save Account' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem; }
    .account-card {
      border-left: 4px solid var(--primary);
      display: flex; flex-direction: column; gap: 1rem;
      padding: 1.25rem;
    }
    .acc-top { display: flex; justify-content: space-between; align-items: flex-start; }
    .acc-icon {
      width: 42px; height: 42px; border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.5rem;
    }
    .acc-actions { display: flex; gap: 0.25rem; opacity: 0.4; transition: var(--t); }
    .account-card:hover .acc-actions { opacity: 1; }
    .acc-info { display: flex; flex-direction: column; gap: 0.125rem; }
    .acc-name { font-size: 1.1rem; font-weight: 700; color: var(--text-1); }
    .acc-balance { font-size: 1.75rem; font-weight: 800; color: var(--text-1); font-variant-numeric: tabular-nums; line-height: 1.1; margin-top: 0.5rem; }
    .mt-4 { margin-top: 1rem; }
  `]
})
export class AccountsComponent implements OnInit {
  private accountService = inject(AccountService);
  private toast = inject(ToastService);
  private confirmService = inject(ConfirmService);

  accounts = signal<Account[]>([]);
  loading = signal(true);
  saving = signal(false);

  showModal = signal(false);
  editingId = signal<string | null>(null);

  formData = {
    name: '', type: 'bank', initial_balance: 0, icon: '🏦', color: '#f5c518'
  };

  ngOnInit() { this.loadAccounts(); }

  loadAccounts() {
    this.loading.set(true);
    this.accountService.getAll().subscribe({
      next: (res) => { if (res.success) this.accounts.set(res.data!); this.loading.set(false); },
      error: () => { this.toast.error('Failed to load accounts'); this.loading.set(false); }
    });
  }

  openModal(acc?: Account) {
    if (acc) {
      this.editingId.set(acc.id);
      this.formData = { name: acc.name, type: acc.type, initial_balance: Number(acc.initial_balance), icon: acc.icon, color: acc.color };
    } else {
      this.editingId.set(null);
      this.formData = { name: '', type: 'bank', initial_balance: 0, icon: '🏦', color: '#f5c518' };
    }
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  saveAccount() {
    if (!this.formData.name) return this.toast.error('Account name is required');
    this.saving.set(true);

    const req$ = this.editingId()
      ? this.accountService.update(this.editingId()!, this.formData as any)
      : this.accountService.create(this.formData as any);

    req$.subscribe({
      next: (res) => {
        if (res.success) { this.toast.success('Account saved successfully'); this.loadAccounts(); this.closeModal(); }
        else this.toast.error(res.error || 'Failed to save account');
        this.saving.set(false);
      },
      error: () => { this.toast.error('Failed to save account'); this.saving.set(false); }
    });
  }

  async deleteAccount(id: string) {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Account', message: 'Are you sure? This will delete the account but keep linked transactions (account will be unlinked).', confirmText: 'Delete', isDestructive: true
    });
    if (!confirmed) return;

    this.accountService.delete(id).subscribe({
      next: (res) => { if (res.success) { this.toast.success('Account deleted'); this.loadAccounts(); } },
      error: () => this.toast.error('Failed to delete account')
    });
  }
}
