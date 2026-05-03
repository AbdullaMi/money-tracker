import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Category } from '../../core/models';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="categories-page animate-in">
      <div class="page-header">
        <div><h1>Categories</h1><p>Manage your transaction categories</p></div>
      </div>

      <div class="cat-grid">
        <!-- Income -->
        <div class="card">
          <div class="cat-col-header income">
            <span class="icon">trending_up</span> Income Categories
            <span class="badge-count">{{ incomeCategories().length }}</span>
          </div>

          <!-- Add form -->
          <div class="add-form" *ngIf="addType() === 'income'">
            <input class="form-input" [(ngModel)]="newName" placeholder="Category name" />
            <div class="add-form-row">
              <input class="form-input" [(ngModel)]="newIcon" placeholder="Icon (emoji)" maxlength="2" style="width:80px" />
              <input class="form-input" type="color" [(ngModel)]="newColor" style="width:52px;padding:0.3rem;cursor:pointer" />
              <button class="btn btn-primary btn-sm" (click)="addCategory('income')" [disabled]="!newName.trim()">Add</button>
              <button class="btn btn-ghost btn-sm" (click)="addType.set(null)">Cancel</button>
            </div>
          </div>

          <div class="cat-list">
            <div *ngFor="let c of incomeCategories()" class="cat-item">
              <span class="cat-icon" [style.background]="c.color + '22'">{{ c.icon }}</span>
              <span class="cat-name">{{ c.name }}</span>
              <span class="system-badge" *ngIf="!c.user_id">System</span>
              <button class="btn btn-icon btn-ghost del-btn" *ngIf="c.user_id"
                      (click)="deleteCategory(c)" title="Delete">
                <span class="icon">delete_outline</span>
              </button>
            </div>

            <button class="btn btn-ghost add-cat-btn" (click)="startAdd('income')"
                    *ngIf="addType() !== 'income'">
              <span class="icon">add</span> Add category
            </button>
          </div>
        </div>

        <!-- Expense -->
        <div class="card">
          <div class="cat-col-header expense">
            <span class="icon">trending_down</span> Expense Categories
            <span class="badge-count">{{ expenseCategories().length }}</span>
          </div>

          <div class="add-form" *ngIf="addType() === 'expense'">
            <input class="form-input" [(ngModel)]="newName" placeholder="Category name" />
            <div class="add-form-row">
              <input class="form-input" [(ngModel)]="newIcon" placeholder="Icon (emoji)" maxlength="2" style="width:80px" />
              <input class="form-input" type="color" [(ngModel)]="newColor" style="width:52px;padding:0.3rem;cursor:pointer" />
              <button class="btn btn-primary btn-sm" (click)="addCategory('expense')" [disabled]="!newName.trim()">Add</button>
              <button class="btn btn-ghost btn-sm" (click)="addType.set(null)">Cancel</button>
            </div>
          </div>

          <div class="cat-list">
            <div *ngFor="let c of expenseCategories()" class="cat-item">
              <span class="cat-icon" [style.background]="c.color + '22'">{{ c.icon }}</span>
              <span class="cat-name">{{ c.name }}</span>
              <span class="system-badge" *ngIf="!c.user_id">System</span>
              <button class="btn btn-icon btn-ghost del-btn" *ngIf="c.user_id"
                      (click)="deleteCategory(c)" title="Delete">
                <span class="icon">delete_outline</span>
              </button>
            </div>

            <button class="btn btn-ghost add-cat-btn" (click)="startAdd('expense')"
                    *ngIf="addType() !== 'expense'">
              <span class="icon">add</span> Add category
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .categories-page { display: flex; flex-direction: column; gap: 1.5rem; }

    .cat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;
      @media (max-width: 768px) { grid-template-columns: 1fr; } }

    .cat-col-header {
      display: flex; align-items: center; gap: 0.5rem;
      font-size: 0.875rem; font-weight: 700; margin-bottom: 1.25rem;
      padding-bottom: 1rem; border-bottom: 1px solid var(--border);
      .icon { font-size: 1.125rem; }
      &.income { color: var(--income); }
      &.expense { color: var(--expense); }
    }

    .badge-count {
      margin-left: auto;
      background: var(--bg-input); border: 1px solid var(--border);
      border-radius: var(--r-pill); padding: 0.1rem 0.5rem;
      font-size: 0.72rem; font-weight: 700; color: var(--text-2);
    }

    .cat-list { display: flex; flex-direction: column; gap: 0.5rem; }

    .cat-item {
      display: flex; align-items: center; gap: 0.75rem;
      padding: 0.625rem 0.75rem;
      border-radius: var(--r-sm);
      background: var(--bg-input);
      transition: var(--t);
      &:hover { background: var(--bg-card-hover); }
    }

    .cat-icon {
      width: 36px; height: 36px;
      border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.125rem; flex-shrink: 0;
    }

    .cat-name { flex: 1; font-size: 0.875rem; font-weight: 500; color: var(--text-1); }

    .system-badge {
      font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
      color: var(--text-3); background: var(--bg-input);
      border: 1px solid var(--border); border-radius: var(--r-pill); padding: 0.1rem 0.5rem;
    }

    .del-btn { color: var(--text-3); &:hover { color: var(--expense); } }

    .add-form { background: var(--bg-input); border-radius: var(--r-sm); padding: 0.875rem; margin-bottom: 0.75rem; display: flex; flex-direction: column; gap: 0.625rem; }
    .add-form-row { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }

    .add-cat-btn { justify-content: flex-start; color: var(--text-3); font-size: 0.875rem; gap: 0.375rem;
      .icon { font-size: 1rem; } &:hover { color: var(--primary); } }
  `],
})
export class CategoriesComponent implements OnInit {
  private catService = inject(CategoryService);
  private toast = inject(ToastService);
  private confirmService = inject(ConfirmService);

  categories = signal<Category[]>([]);
  addType = signal<'income' | 'expense' | null>(null);
  newName = ''; newIcon = '📁'; newColor = '#6366f1';

  incomeCategories = () => this.categories().filter(c => c.type === 'income');
  expenseCategories = () => this.categories().filter(c => c.type === 'expense');

  ngOnInit(): void { this.load(); }

  load(): void {
    this.catService.getAll().subscribe(res => { if (res.success && res.data) this.categories.set(res.data); });
  }

  startAdd(type: 'income' | 'expense'): void {
    this.addType.set(type); this.newName = ''; this.newIcon = '📁'; this.newColor = '#6366f1';
  }

  addCategory(type: 'income' | 'expense'): void {
    if (!this.newName.trim()) return;
    this.catService.create({ name: this.newName.trim(), type, icon: this.newIcon, color: this.newColor }).subscribe(res => {
      if (res.success) { this.toast.success('Category added!'); this.addType.set(null); this.load(); }
      else this.toast.error(res.error || 'Failed');
    });
  }

  async deleteCategory(c: Category): Promise<void> {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Category',
      message: `Are you sure you want to delete "${c.name}"?`,
      confirmText: 'Delete',
      isDestructive: true
    });
    
    if (!confirmed) return;
    
    this.catService.delete(c.id).subscribe(res => {
      if (res.success) { this.toast.success('Deleted'); this.load(); }
      else this.toast.error('Failed to delete');
    });
  }
}
