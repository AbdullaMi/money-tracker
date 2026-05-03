import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../core/services/transaction.service';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Transaction, Category, TransactionFilters, Pagination, Account } from '../../core/models';
import { TransactionFormComponent } from '../../shared/components/transaction-form/transaction-form.component';
import { AccountService } from '../../core/services/account.service';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';
import { CustomSelectComponent, SelectOption } from '../../shared/components/custom-select/custom-select.component';
import { CustomDatepickerComponent } from '../../shared/components/custom-datepicker/custom-datepicker.component';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, TransactionFormComponent, CurrencyFormatPipe, CustomSelectComponent, CustomDatepickerComponent],

  template: `
    <div class="tx-page animate-in">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h1>Transactions</h1>
          <p>{{ pagination()?.total || 0 }} records found</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-secondary" (click)="exportCsv()">
            <span class="icon">download</span> Export CSV
          </button>
          <button class="btn btn-primary" (click)="openForm(null)">
            <span class="icon">add</span> Add Transaction
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="card filters-card">
        <div class="filters-row">
          <div class="form-group search-group">
            <div class="search-wrap">
              <span class="icon search-ico">search</span>
              <input class="form-input search-input" type="text"
                     [(ngModel)]="filters.search" (ngModelChange)="onFilterChange()"
                     placeholder="Search by note…" />
            </div>
          </div>

          <app-custom-select
            [options]="typeOptions"
            [(ngModel)]="filters.type"
            (ngModelChange)="onFilterChange()">
          </app-custom-select>

          <app-custom-select
            [options]="categoryOptions()"
            [(ngModel)]="filters.category_id"
            (ngModelChange)="onFilterChange()">
          </app-custom-select>

          <app-custom-select
            [options]="accountOptions()"
            [(ngModel)]="filters.account_id"
            (ngModelChange)="onFilterChange()">
          </app-custom-select>

          <app-custom-datepicker
            [(ngModel)]="filters.date"
            (ngModelChange)="onFilterChange()">
          </app-custom-datepicker>

          <button class="btn btn-ghost btn-icon" (click)="clearFilters()" title="Clear filters">
            <span class="icon">filter_alt_off</span>
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="card table-card" *ngIf="!loading(); else loadingTpl">
        <div class="table-wrap" *ngIf="transactions().length; else emptyTpl">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Account</th>
                <th>Note</th>
                <th>Type</th>
                <th class="text-right">Amount</th>
                <th class="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let t of transactions()">
                <td class="bold">{{ t.date | date:'MMM d, y' }}</td>
                <td>
                  <span class="chip">
                    {{ t.categories?.icon || '📦' }} {{ t.categories?.name || '—' }}
                  </span>
                </td>
                <td>
                  <div class="chip-group" style="display:flex; flex-direction:column; gap:4px">
                    <span class="chip" *ngIf="t.accounts">
                      {{ t.type === 'transfer' ? 'From:' : '' }} {{ t.accounts.icon }} {{ t.accounts.name }}
                    </span>
                    <span class="chip" *ngIf="t.type === 'transfer' && t.to_account_id" style="border-style:dashed">
                      To: {{ getAccount(t.to_account_id)?.icon }} {{ getAccount(t.to_account_id)?.name }}
                    </span>
                    <span class="text-3" *ngIf="!t.accounts">—</span>
                  </div>
                </td>
                <td class="note-cell">{{ t.note || '—' }}</td>
                <td><span class="badge" [class]="t.type">{{ t.type }}</span></td>
                <td class="text-right">
                  <span [class]="t.type === 'income' ? 'text-income' : (t.type === 'expense' ? 'text-expense' : 'text-1')"
                        style="font-weight:700;font-variant-numeric:tabular-nums">
                    {{ t.type === 'income' ? '+' : (t.type === 'expense' ? '−' : '⇄') }}{{ t.amount | currency2 }}
                  </span>
                </td>
                <td class="text-center">
                  <button class="btn btn-icon btn-ghost" (click)="openForm(t)" title="Edit">
                    <span class="icon">edit</span>
                  </button>
                  <button class="btn btn-icon btn-ghost" style="color:var(--expense)"
                          (click)="confirmDelete(t)" title="Delete">
                    <span class="icon">delete_outline</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Pagination -->
          <div class="pagination" *ngIf="pagination() && pagination()!.total > 0">
            <button class="page-btn" (click)="goPage(1)" [disabled]="filters.page === 1">
              <span class="icon" style="font-size:0.9rem">first_page</span>
            </button>
            <button class="page-btn" (click)="goPage((filters.page || 1) - 1)"
                    [disabled]="filters.page === 1">
              <span class="icon" style="font-size:0.9rem">chevron_left</span>
            </button>
            <span class="page-info">
              Page {{ filters.page }} of {{ pagination()!.totalPages }}
            </span>
            <button class="page-btn" (click)="goPage((filters.page || 1) + 1)"
                    [disabled]="filters.page === pagination()!.totalPages">
              <span class="icon" style="font-size:0.9rem">chevron_right</span>
            </button>
            <button class="page-btn" (click)="goPage(pagination()!.totalPages)"
                    [disabled]="filters.page === pagination()!.totalPages">
              <span class="icon" style="font-size:0.9rem">last_page</span>
            </button>
            <select class="form-select" style="width:auto;padding:0.3rem 0.5rem;font-size:0.8rem"
                    [ngModel]="filters.limit" (ngModelChange)="onLimitChange($event)">
              <option [value]="10">10 / page</option>
              <option [value]="25">25 / page</option>
              <option [value]="50">50 / page</option>
            </select>
          </div>
        </div>

        <ng-template #emptyTpl>
          <div class="empty-state">
            <span class="icon">receipt_long</span>
            <p>No transactions found</p>
            <button class="btn btn-secondary" (click)="openForm(null)">Add first transaction</button>
          </div>
        </ng-template>
      </div>

      <ng-template #loadingTpl>
        <div class="card">
          <div *ngFor="let i of [1,2,3,4,5]" class="skeleton" style="height:52px;margin-bottom:0.5rem"></div>
        </div>
      </ng-template>

      <!-- Slide-out form -->
      <div class="modal-overlay" *ngIf="showForm()" (click)="showForm.set(false)">
        <div class="modal" (click)="$event.stopPropagation()">
          <app-transaction-form
            [transaction]="editingTx()"
            [saving]="saving()"
            (submitted)="onFormSubmit($event)"
            (cancel)="showForm.set(false)" />
        </div>
      </div>
    </div>
  `,
  styles: [`
    .tx-page { display: flex; flex-direction: column; gap: 1.5rem; }

    .filters-card { padding: 1rem 1.25rem; }
    .filters-row {
      display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;
      .search-group { flex: 1; min-width: 220px; }
      select { min-width: 150px; flex-shrink: 0; }
    }

    .search-wrap { position: relative; }
    .search-ico { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--text-3); font-size: 1.125rem; pointer-events: none; }
    .search-input { padding-left: 2.25rem; }

    /* Premium date filter wrapper */
    .date-filter-wrap {
      position: relative;
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      min-width: 160px;
    }
    .date-icon {
      position: absolute;
      left: 0.75rem;
      color: var(--primary);
      font-size: 1rem;
      pointer-events: none;
      z-index: 1;
      opacity: 0.8;
    }
    .date-input {
      padding-left: 2.25rem;
      width: 100%;
    }

    .table-card { padding: 0; overflow: hidden; }
    .table-wrap { overflow-x: auto; }

    .note-cell {
      max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
  `],
})
export class TransactionsComponent implements OnInit {
  private txService = inject(TransactionService);
  private catService = inject(CategoryService);
  private toast = inject(ToastService);
  private confirmService = inject(ConfirmService);

  transactions = signal<Transaction[]>([]);
  categories = signal<Category[]>([]);
  pagination = signal<Pagination | null>(null);
  loading = signal(true);
  showForm = signal(false);
  saving = signal(false);
  editingTx = signal<Transaction | null>(null);

  private accService = inject(AccountService);
  accounts = signal<Account[]>([]);

  filters: TransactionFilters = { page: 1, limit: 10, type: '', category_id: '', account_id: '', search: '', date: '' };

  typeOptions: SelectOption[] = [
    { value: '', label: 'All types' },
    { value: 'income', label: '📈 Income' },
    { value: 'expense', label: '📉 Expense' },
    { value: 'transfer', label: '🔄 Transfer' },
  ];

  categoryOptions = () => [
    { value: '', label: 'All categories' } as SelectOption,
    ...this.categories().map(c => ({ value: c.id, label: `${c.icon} ${c.name}` } as SelectOption)),
  ];

  accountOptions = () => [
    { value: '', label: 'All accounts' } as SelectOption,
    ...this.accounts().map(a => ({ value: a.id, label: `${a.icon} ${a.name}` } as SelectOption)),
  ];

  ngOnInit(): void {
    this.catService.getAll().subscribe(res => { if (res.success && res.data) this.categories.set(res.data); });
    this.accService.getAll().subscribe(res => { if (res.success && res.data) this.accounts.set(res.data); });
    this.loadTransactions();
  }

  getAccount(id: string): Account | undefined {
    return this.accounts().find(a => a.id === id);
  }

  loadTransactions(): void {
    this.loading.set(true);
    this.txService.getAll(this.filters).subscribe({
      next: res => {
        if (res.success) {
          this.transactions.set(res.data || []);
          this.pagination.set(res.pagination || null);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onFilterChange(): void { this.filters.page = 1; this.loadTransactions(); }

  clearFilters(): void {
    this.filters = { page: 1, limit: 10, type: '', category_id: '', account_id: '', search: '', date: '' };
    this.loadTransactions();
  }

  goPage(p: number): void { this.filters.page = p; this.loadTransactions(); }

  onLimitChange(limit: number): void { this.filters.limit = limit; this.filters.page = 1; this.loadTransactions(); }

  openForm(tx: Transaction | null): void { this.editingTx.set(tx); this.showForm.set(true); }

  onFormSubmit(payload: any): void {
    this.saving.set(true);
    const tx = this.editingTx();
    const req$ = tx ? this.txService.update(tx.id, payload) : this.txService.create(payload);
    req$.subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(tx ? 'Transaction updated!' : 'Transaction added!');
          this.showForm.set(false);
          this.loadTransactions();
        } else {
          this.toast.error(res.error || 'Something went wrong');
        }
        this.saving.set(false);
      },
      error: (err) => { this.toast.error(err.error?.error || 'Request failed'); this.saving.set(false); },
    });
  }

  async confirmDelete(tx: Transaction): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Transaction',
      message: `Are you sure you want to delete this ₹${tx.amount} transaction? This action cannot be undone.`,
      confirmText: 'Delete',
      isDestructive: true
    });
    
    if (!confirmed) return;
    
    this.txService.delete(tx.id).subscribe({
      next: () => { this.toast.success('Transaction deleted'); this.loadTransactions(); },
      error: () => this.toast.error('Delete failed'),
    });
  }

  exportCsv(): void {
    const headers = ['Date', 'Type', 'Category', 'Account', 'Note', 'Amount (₹)'];
    const rows = this.transactions().map(t => [t.date, t.type, t.categories?.name || '', t.accounts?.name || '', t.note || '', t.amount.toString()]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast.success('CSV exported!');
  }
}
