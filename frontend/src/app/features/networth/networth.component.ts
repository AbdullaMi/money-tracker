import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables, ChartOptions } from 'chart.js';
import { NetWorthService } from '../../core/services/networth.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { AuthService } from '../../core/services/auth.service';
import { NetWorthSummary, NetWorthAsset, ApiResponse } from '../../core/models';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';

Chart.register(...registerables);

@Component({
  selector: 'app-networth',
  standalone: true,
  imports: [CommonModule, FormsModule, NgChartsModule, CurrencyFormatPipe],
  template: `
    <!-- Lock Screen -->
    <div class="lock-screen" *ngIf="locked()">
      <button class="back-btn" (click)="goBack()">
        <span class="icon">arrow_back</span> Back
      </button>

      <div class="lock-box">
        <div class="lock-icon"><span class="icon">lock</span></div>
        <h2>Net Worth</h2>
        <p class="lock-sub">{{ hasPin() ? 'Enter PIN to unlock' : 'Create a 4-digit PIN to secure your data' }}</p>

        <div class="pin-display">
          <div class="pin-dot" *ngFor="let i of [0,1,2,3]" [class.filled]="pinInput().length > i"></div>
        </div>
        <div class="text-expense" style="height:20px; font-size:0.875rem; margin-bottom:1rem">{{ pinError() }}</div>

        <div class="keypad">
          <button class="key" *ngFor="let n of [1,2,3,4,5,6,7,8,9]" (click)="addPin(n.toString())">{{ n }}</button>
          <button class="key action" *ngIf="hasPin()" (click)="forgotPin()">Forgot?</button>
          <div class="key empty" *ngIf="!hasPin()"></div>
          <button class="key" (click)="addPin('0')">0</button>
          <button class="key action" (click)="removePin()"><span class="icon">backspace</span></button>
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <div class="networth-page animate-in" *ngIf="!locked()">
      <div class="page-header">
        <div>
          <h1>Net Worth Overview</h1>
          <p>Your complete financial picture</p>
        </div>
        <div style="display: flex; gap: 0.75rem;">
          <button class="btn btn-ghost" (click)="changePin()">
            <span class="icon">lock_reset</span> Change PIN
          </button>
          <button class="btn btn-secondary" (click)="lock()">
            <span class="icon">lock_outline</span> Lock
          </button>
        </div>
      </div>

      <div *ngIf="loading()">
        <div class="card skeleton" style="height:200px; margin-bottom:1.5rem"></div>
        <div class="grid" style="display:grid; grid-template-columns:1fr 1fr; gap:1.5rem">
          <div class="card skeleton" style="height:300px"></div>
          <div class="card skeleton" style="height:300px"></div>
        </div>
      </div>

      <div *ngIf="!loading() && summary()">
        <!-- Big Number Hero -->
        <div class="card hero-card">
          <div class="hero-label">Total Net Worth</div>
          <div class="hero-value gold-text">{{ summary()?.totalNetWorth | currency2:0 }}</div>
        </div>

        <div class="nw-layout">
          <!-- Charts -->
          <div class="card chart-card">
            <h3 style="margin-bottom:1.5rem">Asset Allocation</h3>
            <div style="height: 280px; position:relative" *ngIf="summary()?.totalNetWorth! > 0">
              <canvas baseChart [data]="chartData" [options]="chartOptions" type="doughnut"></canvas>
              <div class="chart-center">
                <span style="font-size:1.5rem; font-weight:800; color:var(--text-1)">{{ summary()?.totalNetWorth | currency2:0 }}</span>
              </div>
            </div>
            <div class="empty-state" *ngIf="summary()?.totalNetWorth === 0">
              <span class="icon">pie_chart</span>
              <p>No assets to display</p>
            </div>
          </div>

          <!-- Breakdown -->
          <div class="breakdown-grid">
            <!-- Accounts -->
            <div class="card">
              <div class="bd-header">
                <h3>Accounts</h3>
                <span class="bd-total">{{ summary()?.accounts?.total | currency2:0 }}</span>
              </div>
              <div class="bd-list">
                <div class="bd-item" *ngFor="let acc of summary()?.accounts?.items">
                  <span>{{ acc.name }}</span>
                  <span class="bold">{{ acc.balance | currency2:0 }}</span>
                </div>
                <div class="empty-hint" *ngIf="!summary()?.accounts?.items?.length">No accounts added</div>
              </div>
            </div>

            <!-- Investments -->
            <div class="card">
              <div class="bd-header">
                <h3>Investments</h3>
                <span class="bd-total">{{ summary()?.investments?.total | currency2:0 }}</span>
              </div>
              <div class="bd-list">
                <div class="bd-item" *ngFor="let inv of summary()?.investments?.items">
                  <span>{{ inv.name }}</span>
                  <span class="bold">{{ inv.current_value | currency2:0 }}</span>
                </div>
                <div class="empty-hint" *ngIf="!summary()?.investments?.items?.length">No investments added</div>
              </div>
            </div>

            <!-- Manual Assets -->
            <div class="card manual-assets">
              <div class="bd-header">
                <h3>Other Assets</h3>
                <span class="bd-total">{{ summary()?.assets?.total | currency2:0 }}</span>
              </div>
              <div class="bd-list">
                <div class="bd-item" *ngFor="let ast of summary()?.assets?.items">
                  <div>
                    <div>{{ ast.name }}</div>
                    <div style="font-size:0.7rem; color:var(--text-3); text-transform:uppercase">{{ ast.category.replace('_', ' ') }}</div>
                  </div>
                  <div style="text-align:right">
                    <div class="bold">{{ ast.value | currency2:0 }}</div>
                    <div class="actions">
                      <button (click)="openModal(ast)"><span class="icon">edit</span></button>
                      <button class="text-expense" (click)="deleteAsset(ast.id)"><span class="icon">delete</span></button>
                    </div>
                  </div>
                </div>
                <div class="empty-hint" *ngIf="!summary()?.assets?.items?.length">No manual assets added</div>
              </div>
              <button class="btn btn-secondary" style="width:100%; margin-top:1rem" (click)="openModal()">
                <span class="icon">add</span> Add Asset
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Asset Modal -->
    <div class="modal-overlay" *ngIf="showModal()">
      <div class="modal-box" style="max-width:400px">
        <h2 style="margin-bottom:1.5rem">{{ editingId() ? 'Edit Asset' : 'Add Asset' }}</h2>

        <div class="form-group" style="margin-bottom:1rem">
          <label class="form-label">Asset Name</label>
          <input class="form-input" [(ngModel)]="formData.name" placeholder="e.g. Home, Car, Gold ring" />
        </div>

        <div class="form-group" style="margin-bottom:1rem">
          <label class="form-label">Category</label>
          <select class="form-select" [(ngModel)]="formData.category">
            <option value="property">Real Estate / Property</option>
            <option value="vehicle">Vehicle</option>
            <option value="jewelry">Jewelry / Gold</option>
            <option value="fd">Fixed Deposit</option>
            <option value="insurance">Insurance (Surrender Value)</option>
            <option value="provident_fund">EPF / PPF</option>
            <option value="other">Other Asset</option>
          </select>
        </div>

        <div class="form-group" style="margin-bottom:1.5rem">
          <label class="form-label">Current Value (₹)</label>
          <input class="form-input" type="number" [(ngModel)]="formData.value" />
        </div>

        <div style="display:flex; justify-content:flex-end; gap:0.75rem">
          <button class="btn btn-ghost" (click)="closeModal()">Cancel</button>
          <button class="btn btn-primary" (click)="saveAsset()" [disabled]="saving()">
            {{ saving() ? 'Saving...' : 'Save Asset' }}
          </button>
        </div>
      </div>
    </div>
    <!-- Password Verification Modal (for Reset/Change) -->
    <div class="modal-overlay" *ngIf="showVerifyModal()" style="z-index: 11000;">
      <div class="modal-box" style="max-width:380px">
        <div class="verify-header" style="text-align:center; margin-bottom:1.5rem">
          <div class="icon" style="font-size:3rem; color:var(--primary); margin-bottom:1rem">security</div>
          <h2>Verify Identity</h2>
          <p style="color:var(--text-2); font-size:0.9rem">Please enter your account password to proceed.</p>
        </div>

        <div class="form-group" style="margin-bottom:1.5rem">
          <label class="form-label">Account Password</label>
          <input class="form-input" type="password" [(ngModel)]="verifyPasswordInput" placeholder="Enter your password" (keyup.enter)="confirmVerify()" />
          <div class="text-expense" *ngIf="verifyError()" style="font-size:0.8rem; margin-top:0.4rem">{{ verifyError() }}</div>
        </div>

        <div style="display:flex; gap:0.75rem">
          <button class="btn btn-ghost flex-1" (click)="closeVerifyModal()">Cancel</button>
          <button class="btn btn-primary flex-1" (click)="confirmVerify()" [disabled]="verifying()">
            {{ verifying() ? 'Verifying...' : 'Verify & Continue' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* Lock Screen */
    .lock-screen { position: fixed; inset: 0; background: var(--bg); z-index: 9990; display: flex; align-items: center; justify-content: center; }
    .lock-box { display: flex; flex-direction: column; align-items: center; max-width: 320px; width: 100%; }
    .lock-icon { width: 64px; height: 64px; background: rgba(245,197,24,0.1); color: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2rem; margin-bottom: 1.5rem; }
    .lock-sub { color: var(--text-2); font-size: 0.9rem; margin-bottom: 2rem; text-align: center; }
    
    .pin-display { display: flex; gap: 1rem; margin-bottom: 1rem; }
    .pin-dot { width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--border-strong); transition: var(--t); }
    .pin-dot.filled { background: var(--primary); border-color: var(--primary); }

    .keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; width: 100%; margin-top: 1rem; }
    .key { background: var(--bg-input); border: 1px solid var(--border); border-radius: 50%; width: 72px; height: 72px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 700; color: var(--text-1); cursor: pointer; transition: var(--t); justify-self: center; }
    .key:active, .key:hover { background: var(--bg-card-hover); border-color: var(--primary); color: var(--primary); }
    .key.action { background: transparent; border: none; font-size: 0.85rem; font-weight: 600; color: var(--text-3); }
    .key.action:hover { color: var(--primary); }
    .key.empty { background: transparent; border: none; cursor: default; }

    .back-btn { position: absolute; top: 2rem; left: 2rem; background: none; border: none; color: var(--text-2); display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-weight: 600; transition: var(--t); }
    .back-btn:hover { color: var(--text-1); transform: translateX(-4px); }

    /* Net Worth Layout */
    .hero-card { text-align: center; padding: 3rem 1rem; margin-bottom: 1.5rem; background: linear-gradient(180deg, var(--bg-card) 0%, rgba(245,197,24,0.02) 100%); }
    .hero-label { font-size: 0.875rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-3); margin-bottom: 0.5rem; }
    .hero-value { font-size: 3.5rem; font-weight: 900; line-height: 1; }

    .nw-layout { display: grid; grid-template-columns: 1fr 2fr; gap: 1.5rem; align-items: start; }
    @media (max-width: 900px) { .nw-layout { grid-template-columns: 1fr; } }

    .chart-center { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }

    .breakdown-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; }
    .bd-header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--border); padding-bottom: 0.75rem; margin-bottom: 0.75rem; }
    .bd-total { font-weight: 800; color: var(--text-1); }
    .bd-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .bd-item { display: flex; justify-content: space-between; align-items: center; font-size: 0.875rem; color: var(--text-2); padding: 0.5rem; border-radius: var(--r-sm); transition: var(--t); }
    .bd-item:hover { background: var(--bg-card-hover); }
    .bd-item .bold { color: var(--text-1); font-weight: 600; }
    .empty-hint { font-size: 0.8rem; color: var(--text-3); font-style: italic; text-align: center; padding: 1rem 0; }

    .manual-assets .actions { display: none; gap: 0.5rem; margin-top: 0.25rem; justify-content: flex-end; }
    .manual-assets .bd-item:hover .actions { display: flex; }
    .manual-assets .actions button { background: none; border: none; cursor: pointer; color: var(--text-3); font-size: 1rem; }
    .manual-assets .actions button:hover { color: var(--primary); }
    .manual-assets .actions button.text-expense:hover { color: var(--expense); }
  `]
})
export class NetWorthComponent implements OnInit {
  private nwService: NetWorthService = inject(NetWorthService);
  private toast: ToastService = inject(ToastService);
  private confirmService: ConfirmService = inject(ConfirmService);
  private router: Router = inject(Router);
  private authService: AuthService = inject(AuthService);

  // --- Lock State ---
  locked = signal(true);
  hasPin = signal(false);
  pinInput = signal('');
  pinError = signal('');

  // --- Verification ---
  showVerifyModal = signal(false);
  verifyPasswordInput = '';
  verifying = signal(false);
  verifyError = signal('');
  onVerifySuccess: (() => void) | null = null;
  private setupPin = '';

  // --- Data State ---
  summary = signal<NetWorthSummary | null>(null);
  loading = signal(false);
  saving = signal(false);

  // --- Modal State ---
  showModal = signal(false);
  editingId = signal<string | null>(null);
  formData = { name: '', category: 'property', value: 0, notes: '' };

  // --- Chart State ---
  chartData: any = { labels: [], datasets: [] };
  chartOptions: ChartOptions<'doughnut'> = {
    responsive: true, maintainAspectRatio: false, cutout: '75%',
    plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', padding: 20 } } }
  };

  ngOnInit() {
    this.checkPin();
  }

  // --- Lock Logic ---
  checkPin() {
    const stored = localStorage.getItem('moneytrack_nw_pin');
    this.hasPin.set(!!stored);
    this.locked.set(true);
    this.pinInput.set('');
  }

  async hashPin(pin: string): Promise<string> {
    const msgUint8 = new TextEncoder().encode(pin);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async addPin(num: string) {
    if (this.pinInput().length >= 4) return;
    this.pinError.set('');
    this.pinInput.update(p => p + num);

    if (this.pinInput().length === 4) {
      if (this.hasPin()) {
        // Verify
        const stored = localStorage.getItem('moneytrack_nw_pin');
        const hash = await this.hashPin(this.pinInput());
        if (hash === stored) {
          this.unlock();
        } else {
          this.pinError.set('Incorrect PIN');
          setTimeout(() => this.pinInput.set(''), 500);
        }
      } else {
        // Setup flow
        if (!this.setupPin) {
          this.setupPin = this.pinInput();
          this.pinInput.set('');
          this.pinError.set('Confirm your PIN');
          this.pinError.update(e => e); // force UI update
          setTimeout(() => this.pinError.set(''), 1500);
        } else {
          if (this.setupPin === this.pinInput()) {
            const hash = await this.hashPin(this.setupPin);
            localStorage.setItem('moneytrack_nw_pin', hash);
            this.hasPin.set(true);
            this.unlock();
          } else {
            this.pinError.set('PINs do not match. Try again.');
            this.setupPin = '';
            setTimeout(() => this.pinInput.set(''), 1000);
          }
        }
      }
    }
  }

  removePin() { this.pinInput.update(p => p.slice(0, -1)); }

  unlock() {
    this.locked.set(false);
    this.loadData();
    // Auto lock after 5 mins of inactivity
    // Simple implementation for now
  }

  lock() {
    this.locked.set(true);
    this.pinInput.set('');
    this.summary.set(null); // Clear data from memory
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  async forgotPin() {
    this.openVerifyModal(() => {
      localStorage.removeItem('nw_pin');
      this.hasPin.set(false);
      this.pinInput.set('');
      this.toast.success('PIN has been reset. Please set a new one.');
      this.closeVerifyModal();
    });
  }

  openVerifyModal(callback: () => void) {
    this.verifyPasswordInput = '';
    this.verifyError.set('');
    this.onVerifySuccess = callback;
    this.showVerifyModal.set(true);
  }

  closeVerifyModal() {
    this.showVerifyModal.set(false);
    this.verifyPasswordInput = '';
    this.verifyError.set('');
    this.onVerifySuccess = null;
  }

  confirmVerify() {
    if (!this.verifyPasswordInput) return this.verifyError.set('Password is required');
    this.verifying.set(true);
    this.verifyError.set('');

    this.authService.verifyPassword(this.verifyPasswordInput).subscribe({
      next: (res: ApiResponse<any>) => {
        if (res.success && this.onVerifySuccess) {
          this.onVerifySuccess();
        } else {
          this.verifyError.set(res.error || 'Invalid password');
        }
        this.verifying.set(false);
      },
      error: (err: any) => {
        this.verifyError.set(err.error?.error || 'Verification failed');
        this.verifying.set(false);
      }
    });
  }

  async changePin() {
    const confirmed = await this.confirmService.confirm({
      title: 'Change PIN',
      message: 'Are you sure you want to change your security PIN?',
      confirmText: 'Change',
    });
    if (!confirmed) return;

    this.openVerifyModal(() => {
      localStorage.removeItem('nw_pin');
      this.hasPin.set(false);
      this.locked.set(true);
      this.pinInput.set('');
      this.toast.info('Please set your new PIN');
      this.closeVerifyModal();
    });
  }

  // --- Data Logic ---
  loadData() {
    this.loading.set(true);
    this.nwService.getSummary().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.summary.set(res.data);
          this.updateChart(res.data);
        }
        this.loading.set(false);
      },
      error: () => { this.toast.error('Failed to load net worth'); this.loading.set(false); }
    });
  }

  updateChart(data: NetWorthSummary) {
    this.chartData = {
      labels: ['Accounts', 'Investments', 'Other Assets'],
      datasets: [{
        data: [data.accounts.total, data.investments.total, data.assets.total],
        backgroundColor: ['#3b82f6', '#10b981', '#f5c518'],
        borderColor: '#0e0e12',
        borderWidth: 2,
        hoverOffset: 4
      }]
    };
  }

  // --- Modal Logic ---
  openModal(ast?: NetWorthAsset) {
    if (ast) {
      this.editingId.set(ast.id);
      this.formData = { name: ast.name, category: ast.category as any, value: Number(ast.value), notes: ast.notes || '' };
    } else {
      this.editingId.set(null);
      this.formData = { name: '', category: 'property', value: 0, notes: '' };
    }
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  saveAsset() {
    if (!this.formData.name || this.formData.value < 0) return this.toast.error('Valid name and value required');
    this.saving.set(true);
    const req$ = this.editingId()
      ? this.nwService.updateAsset(this.editingId()!, this.formData as any)
      : this.nwService.createAsset(this.formData as any);

    req$.subscribe({
      next: (res) => {
        if (res.success) { this.toast.success('Asset saved'); this.loadData(); this.closeModal(); }
        else this.toast.error(res.error || 'Failed to save');
        this.saving.set(false);
      },
      error: () => { this.toast.error('Failed to save asset'); this.saving.set(false); }
    });
  }

  async deleteAsset(id: string) {
    const confirmed = await this.confirmService.confirm({
      title: 'Delete Asset', message: 'Are you sure you want to delete this asset?', confirmText: 'Delete', isDestructive: true
    });
    if (!confirmed) return;

    this.nwService.deleteAsset(id).subscribe({
      next: (res) => { if (res.success) { this.toast.success('Asset deleted'); this.loadData(); } },
      error: () => this.toast.error('Failed to delete asset')
    });
  }
}
