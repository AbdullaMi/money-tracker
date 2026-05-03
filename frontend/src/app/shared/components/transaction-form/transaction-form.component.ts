import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CategoryService } from '../../../core/services/category.service';
import { Transaction, Category, TransactionPayload } from '../../../core/models';
import { CustomDatepickerComponent } from '../custom-datepicker/custom-datepicker.component';
import { CustomSelectComponent, SelectOption } from '../custom-select/custom-select.component';
import { AccountService } from '../../../core/services/account.service';
import { Account } from '../../../core/models';

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CustomDatepickerComponent, CustomSelectComponent],

  template: `
    <div class="tf-wrap">
      <div class="tf-header">
        <h3>{{ transaction() ? 'Edit Transaction' : 'New Transaction' }}</h3>
        <button class="btn btn-icon btn-ghost" (click)="cancel.emit()">
          <span class="icon">close</span>
        </button>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="tf-form" id="tx-form">
        <div class="tf-body">
          <!-- Type toggle -->
          <div class="type-toggle">
            <label class="type-btn" [class.income]="form.value.type === 'income'">
              <input type="radio" formControlName="type" value="income" class="sr-only">
              <span class="icon">trending_up</span> Income
            </label>
            <label class="type-btn" [class.expense]="form.value.type === 'expense'">
              <input type="radio" formControlName="type" value="expense" class="sr-only">
              <span class="icon">trending_down</span> Expense
            </label>
            <label class="type-btn transfer" [class.active]="form.value.type === 'transfer'">
              <input type="radio" formControlName="type" value="transfer" class="sr-only">
              <span class="icon">swap_horiz</span> Transfer
            </label>
          </div>

          <!-- Amount -->
          <div class="form-group">
            <label class="form-label">Amount</label>
            <div class="amount-wrap">
              <span class="amount-prefix">₹</span>
              <input class="form-input amount-input" type="number"
                     formControlName="amount" min="0.01" step="0.01" placeholder="0.00" />
            </div>
            <span class="form-error" *ngIf="form.get('amount')?.touched && form.get('amount')?.invalid">
              Enter a valid amount
            </span>
          </div>

          <!-- Category -->
          <div class="form-group" *ngIf="form.value.type !== 'transfer'">
            <label class="form-label">Category</label>
            <app-custom-select
              formControlName="category_id"
              [options]="categoryOptions()">
            </app-custom-select>
          </div>

          <!-- Destination Account (For Transfer) -->
          <div class="form-group" *ngIf="form.value.type === 'transfer'">
            <label class="form-label">To Account</label>
            <app-custom-select
              formControlName="to_account_id"
              [options]="accountOptions()">
            </app-custom-select>
            <span class="form-error" *ngIf="form.get('to_account_id')?.touched && form.get('to_account_id')?.invalid">
              Destination account is required
            </span>
          </div>

          <!-- Account -->
          <div class="form-group">
            <label class="form-label">{{ form.value.type === 'transfer' ? 'From Account' : 'Account' }}</label>
            <app-custom-select
              formControlName="account_id"
              [options]="accountOptions()">
            </app-custom-select>
            <span class="form-error" *ngIf="form.get('account_id')?.touched && form.get('account_id')?.invalid">
              Account is required
            </span>
          </div>

          <!-- Date picker -->
          <div class="form-group">
            <label class="form-label">Date</label>
            <app-custom-datepicker
              formControlName="date"
              [max]="today">
            </app-custom-datepicker>
            <span class="form-error" *ngIf="form.get('date')?.touched && form.get('date')?.invalid">
              Date is required
            </span>
          </div>

          <!-- Note -->
          <div class="form-group">
            <label class="form-label">Note <span style="font-weight:400;color:var(--text-3)">(optional)</span></label>
            <textarea class="form-textarea" formControlName="note" rows="2"
                      placeholder="e.g. Grocery run, Netflix subscription…"></textarea>
          </div>
        </div>
        <button type="submit" style="display: none;"></button>
      </form>

      <div class="tf-footer">
        <button type="button" class="btn btn-secondary" (click)="cancel.emit()">Cancel</button>
        <button type="button" class="btn btn-primary" (click)="onSubmit()" [disabled]="form.invalid || saving()">
          <span class="icon" *ngIf="!saving()">{{ transaction() ? 'edit' : 'add' }}</span>
          {{ saving() ? 'Saving…' : (transaction() ? 'Update' : 'Add Transaction') }}
        </button>
      </div>
    </div>
  `,

  styles: [`
    :host { display: contents; }

    .tf-wrap {
      display: flex;
      flex-direction: column;
      height: 100%;
      max-height: 100%;
      overflow: hidden;
    }

    .tf-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
      h3 { font-size: 1.1rem; font-weight: 700; }
    }

    .tf-form {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }

    .tf-body {
      flex: 1;
      overflow-y: auto;
      padding: 1.25rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .tf-body::-webkit-scrollbar { width: 4px; }
    .tf-body::-webkit-scrollbar-thumb { background: rgba(245,197,24,0.2); border-radius: 4px; }

    .tf-footer {
      display: flex;
      gap: 0.75rem;
      justify-content: flex-end;
      padding: 1rem 1.5rem;
      border-top: 1px solid var(--border);
      flex-shrink: 0;
      background: var(--bg-surface);
      
      @media (max-width: 768px) {
        padding-bottom: max(1.5rem, env(safe-area-inset-bottom));
      }
    }

    /* Type toggle */
    .type-toggle {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
    }

    .type-btn {
      display: flex; align-items: center; justify-content: center; gap: 0.5rem;
      padding: 0.75rem;
      border-radius: var(--r-sm);
      font-size: 0.875rem; font-weight: 600;
      color: var(--text-2);
      background: var(--bg-input);
      border: 2px solid var(--border);
      cursor: pointer;
      transition: var(--t);
      font-family: var(--font);
      user-select: none;
      .icon { font-size: 1.125rem; }
      &:hover { border-color: var(--border-strong); color: var(--text-1); }
      &.income { background: var(--income-bg); border-color: var(--income-border); color: var(--income); }
      &.expense { background: var(--expense-bg); border-color: var(--expense-border); color: var(--expense); }
      &.transfer { 
        &.active, &:has(input:checked) { background: rgba(59,130,246,0.1); border-color: rgba(59,130,246,0.4); color: #3b82f6; }
      }
    }

    .sr-only {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;
    }

    /* Amount */
    .amount-wrap { position: relative; display: flex; align-items: center; }
    .amount-prefix {
      position: absolute; left: 0.875rem;
      font-size: 1rem; font-weight: 700;
      color: var(--text-2); pointer-events: none;
    }
    .amount-input { padding-left: 2rem; font-size: 1.125rem; font-weight: 700; }
  `],
})
export class TransactionFormComponent implements OnInit {
  transaction = input<Transaction | null>(null);
  saving = input<boolean>(false);
  submitted = output<TransactionPayload>();
  cancel = output();

  private fb = inject(FormBuilder);
  private categoryService = inject(CategoryService);
  private accountService = inject(AccountService);

  form!: FormGroup;
  categories = signal<Category[]>([]);
  accounts = signal<Account[]>([]);
  filteredCategories = signal<Category[]>([]);
  today = new Date().toISOString().split('T')[0];

  ngOnInit(): void {
    const t = this.transaction();
    this.form = this.fb.group({
      amount: [t?.amount || '', [Validators.required, Validators.min(0.01)]],
      type: [t?.type || 'expense', Validators.required],
      category_id: [t?.category_id || ''],
      account_id: [t?.account_id || '', Validators.required],
      to_account_id: [t?.to_account_id || ''],
      date: [t?.date ? t.date.split('T')[0] : this.today, Validators.required],
      note: [t?.note || ''],
    });

    this.updateValidations();

    this.categoryService.getAll().subscribe((res) => {
      if (res.success && res.data) {
        this.categories.set(res.data);
        this.filterCategories();
      }
    });

    this.accountService.getAll().subscribe((res) => {
      if (res.success && res.data) {
        this.accounts.set(res.data);
      }
    });

    this.form.get('type')?.valueChanges.subscribe(() => {
      this.form.patchValue({ category_id: '', to_account_id: '' });
      this.filterCategories();
      this.updateValidations();
    });
  }

  updateValidations(): void {
    const type = this.form.value.type;
    const catCtrl = this.form.get('category_id');
    const toAccCtrl = this.form.get('to_account_id');

    if (type === 'transfer') {
      catCtrl?.clearValidators();
      toAccCtrl?.setValidators([Validators.required]);
    } else {
      catCtrl?.setValidators([Validators.required]);
      toAccCtrl?.clearValidators();
    }
    catCtrl?.updateValueAndValidity();
    toAccCtrl?.updateValueAndValidity();
  }

  setType(type: 'income' | 'expense'): void {
    this.form.patchValue({ type, category_id: '' });
  }

  filterCategories(): void {
    const type = this.form.value.type;
    this.filteredCategories.set(this.categories().filter(c => c.type === type));
  }

  categoryOptions(): SelectOption[] {
    return [
      { value: '', label: '— Select category —' },
      ...this.filteredCategories().map(c => ({ value: c.id, label: `${c.icon} ${c.name}` }))
    ];
  }

  accountOptions(): SelectOption[] {
    return [
      { value: '', label: '— Select account —' },
      ...this.accounts().map(a => ({ value: a.id, label: `${a.icon} ${a.name}` }))
    ];
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    this.submitted.emit({
      amount: parseFloat(v.amount),
      type: v.type,
      category_id: v.type !== 'transfer' ? (v.category_id || undefined) : undefined,
      account_id: v.account_id || undefined,
      to_account_id: v.type === 'transfer' ? (v.to_account_id || undefined) : undefined,
      note: v.note?.trim() || undefined,
      date: v.date,
    });
  }
}
