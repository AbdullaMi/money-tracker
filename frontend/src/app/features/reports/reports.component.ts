import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgChartsModule } from 'ng2-charts';
import { Chart, registerables } from 'chart.js';
import { ReportService } from '../../core/services/report.service';
import { MonthlySummary, YearlySummary, CategoryBreakdown } from '../../core/models';
import { CurrencyFormatPipe } from '../../shared/pipes/currency-format.pipe';
import { CustomSelectComponent, SelectOption } from '../../shared/components/custom-select/custom-select.component';
import { AccountService } from '../../core/services/account.service';

Chart.register(...registerables);

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, NgChartsModule, CurrencyFormatPipe, CustomSelectComponent],
  template: `
    <div class="reports-page animate-in">
      <div class="page-header">
        <div><h1>Reports</h1><p>Insights into your spending habits</p></div>
      </div>

      <div class="tabs">
        <button class="tab-btn" [class.active]="tab()==='monthly'" (click)="tab.set('monthly')">Monthly</button>
        <button class="tab-btn" [class.active]="tab()==='yearly'" (click)="tab.set('yearly')">Yearly</button>
      </div>

      <!-- Monthly -->
      <div *ngIf="tab()==='monthly'" class="tab-content animate-in">
        <div class="period-row" style="display:flex; gap:1.25rem; align-items:center; flex-wrap:wrap; margin-bottom:1.5rem">
          <span class="period-label">Period</span>
          <app-custom-select class="period-select"
            [options]="monthOptions"
            [(ngModel)]="selectedMonth"
            (ngModelChange)="loadMonthly()"
            style="min-width: 120px">
          </app-custom-select>
          <app-custom-select class="period-select"
            [options]="yearOptions"
            [(ngModel)]="selectedYear"
            (ngModelChange)="loadMonthly()"
            style="min-width: 100px">
          </app-custom-select>

          <div style="width:1px; height:24px; background:var(--border); margin:0 0.5rem"></div>

          <span class="period-label">Account</span>
          <app-custom-select class="period-select"
            [options]="accountOptions()"
            [(ngModel)]="selectedAccount"
            (ngModelChange)="loadMonthly()"
            style="min-width: 160px">
          </app-custom-select>
          
          <div style="width:1px; height:24px; background:var(--border); margin:0 0.5rem"></div>

          <span class="period-label">Analysis</span>
          <div class="tabs analysis-toggle">
            <button class="tab-btn" [class.active]="filterType()==='all'" (click)="setFilter('all')">All</button>
            <button class="tab-btn" [class.active]="filterType()==='income'" (click)="setFilter('income')">Income</button>
            <button class="tab-btn" [class.active]="filterType()==='expense'" (click)="setFilter('expense')">Expense</button>
          </div>
        </div>

        <div class="summary-cards" *ngIf="monthly()">
          <div class="card summary-card">
            <span class="sc-icon">📈</span><span class="sc-label">Income</span>
            <span class="sc-value text-income">{{monthly()!.summary.income | currency2}}</span>
          </div>
          <div class="card summary-card">
            <span class="sc-icon">📉</span><span class="sc-label">Expenses</span>
            <span class="sc-value text-expense">{{monthly()!.summary.expenses | currency2}}</span>
          </div>
          <div class="card summary-card">
            <span class="sc-icon">💰</span><span class="sc-label">Balance</span>
            <span class="sc-value" [class.text-income]="monthly()!.summary.balance>=0" [class.text-expense]="monthly()!.summary.balance<0">
              {{monthly()!.summary.balance | currency2}}
            </span>
          </div>
        </div>

        <div class="charts-row" *ngIf="monthly()">
          <div class="card">
            <h3 style="margin-bottom:1rem">Analysis: {{ filterType() | titlecase }}</h3>
            <div style="position:relative;height:260px" *ngIf="pieData.labels?.length; else noPie">
              <canvas baseChart [data]="pieData" [options]="pieOptions" type="doughnut"></canvas>
            </div>
            <ng-template #noPie><div class="empty-state"><span class="icon">pie_chart</span><p>No expense data</p></div></ng-template>
          </div>
          <div class="card">
            <h3 style="margin-bottom:1rem">Category Breakdown</h3>
            <div class="breakdown-list" *ngIf="filteredBreakdown.length; else noBk">
              <div *ngFor="let c of filteredBreakdown" class="breakdown-item">
                <span style="font-size:1.25rem">{{c.icon}}</span>
                <div style="flex:1">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <span style="font-size:0.85rem;font-weight:600;color:var(--text-1)">{{c.name}}</span>
                    <span style="font-size:0.85rem;font-weight:700" [class]="c.type==='income'?'text-income':'text-expense'">{{c.total | currency2}}</span>
                  </div>
                  <div class="progress-track" style="height:5px;margin-top:4px">
                    <div class="progress-fill" [class]="c.type==='expense'?'danger':'safe'" [style.width.%]="getPercent(c)"></div>
                  </div>
                </div>
              </div>
            </div>
            <ng-template #noBk><div class="empty-state"><p>No data</p></div></ng-template>
          </div>
        </div>
      </div>

      <!-- Yearly -->
      <div *ngIf="tab()==='yearly'" class="tab-content animate-in">
        <div class="period-row" style="display:flex; gap:1.25rem; align-items:center; flex-wrap:wrap; margin-bottom:1.5rem">
          <span class="period-label">Period</span>
          <app-custom-select class="period-select"
            [options]="yearOptions"
            [(ngModel)]="selectedYear"
            (ngModelChange)="loadYearly()"
            style="min-width: 100px">
          </app-custom-select>

          <div style="width:1px; height:24px; background:var(--border); margin:0 0.5rem"></div>

          <span class="period-label">Account</span>
          <app-custom-select class="period-select"
            [options]="accountOptions()"
            [(ngModel)]="selectedAccount"
            (ngModelChange)="loadYearly()"
            style="min-width: 160px">
          </app-custom-select>

          <div style="width:1px; height:24px; background:var(--border); margin:0 0.5rem"></div>

          <span class="period-label">Analysis</span>
          <div class="tabs analysis-toggle">
            <button class="tab-btn" [class.active]="filterType()==='all'" (click)="setFilter('all')">All</button>
            <button class="tab-btn" [class.active]="filterType()==='income'" (click)="setFilter('income')">Income</button>
            <button class="tab-btn" [class.active]="filterType()==='expense'" (click)="setFilter('expense')">Expense</button>
          </div>
        </div>

        <div class="summary-cards" *ngIf="yearly()">
          <div class="card summary-card">
            <span class="sc-icon">📈</span><span class="sc-label">Total Income</span>
            <span class="sc-value text-income">{{yearly()!.summary.totalIncome | currency2}}</span>
          </div>
          <div class="card summary-card">
            <span class="sc-icon">📉</span><span class="sc-label">Total Expenses</span>
            <span class="sc-value text-expense">{{yearly()!.summary.totalExpenses | currency2}}</span>
          </div>
          <div class="card summary-card">
            <span class="sc-icon">💰</span><span class="sc-label">Net Balance</span>
            <span class="sc-value" [class.text-income]="yearly()!.summary.balance>=0" [class.text-expense]="yearly()!.summary.balance<0">
              {{yearly()!.summary.balance | currency2}}
            </span>
          </div>
        </div>

        <div class="card" *ngIf="yearly()">
          <h3 style="margin-bottom:1.25rem">Monthly Trend — {{selectedYear}}</h3>
          <div style="position:relative;height:300px">
            <canvas baseChart [data]="yearBarData" [options]="yearBarOptions" type="bar"></canvas>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reports-page { display: flex; flex-direction: column; gap: 1.5rem; }
    .tab-content { display: flex; flex-direction: column; gap: 1.5rem; }
    .period-select { min-width: 160px; max-width: 200px; }
    .summary-cards { display: grid; grid-template-columns: repeat(3,1fr); gap: 1rem; @media(max-width:768px){grid-template-columns:1fr;} }
    .summary-card { display:flex;flex-direction:column;align-items:center;gap:0.375rem;text-align:center;padding:1.75rem; }
    .sc-icon { font-size:2rem; }
    .sc-label { font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-3); }
    .sc-value { font-size:1.625rem;font-weight:800;font-variant-numeric:tabular-nums; }
    .charts-row { display:grid;grid-template-columns:1fr 1fr;gap:1.5rem; @media(max-width:960px){grid-template-columns:1fr;} }
    .breakdown-list { display:flex;flex-direction:column;gap:0.875rem; }
    .breakdown-item { display:flex;align-items:flex-start;gap:0.75rem; }

    .analysis-toggle {
      height: 42px;
      padding: 0.2rem;
      .tab-btn {
        padding: 0 1.25rem;
        height: 100%;
        display: flex;
        align-items: center;
        font-size: 0.8rem;
      }
    }
  `],
})
export class ReportsComponent implements OnInit {
  private reportService = inject(ReportService);
  private accountService = inject(AccountService);

  selectedAccount = '';
  accountOptions = signal<SelectOption[]>([{ value: '', label: 'All Accounts' }]);

  tab = signal<'monthly'|'yearly'>('monthly');
  filterType = signal<'all'|'income'|'expense'>('all');
  monthly = signal<MonthlySummary|null>(null);
  yearly = signal<YearlySummary|null>(null);

  now = new Date();
  selectedMonth = this.now.getMonth() + 1;
  selectedYear = this.now.getFullYear();
  months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  years = Array.from({length:5},(_,i)=>this.now.getFullYear()-i);

  monthOptions: SelectOption[] = this.months.map((m, i) => ({ value: i + 1, label: m }));
  yearOptions: SelectOption[] = this.years.map(y => ({ value: y, label: String(y) }));


  pieData: any = { labels:[], datasets:[] };
  pieOptions: any = { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'right',labels:{color:'#94a3b8',font:{family:'Inter',size:11}}}}, cutout:'65%' };

  yearBarData: any = { labels:[], datasets:[] };
  yearBarOptions: any = { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'top',labels:{color:'#94a3b8',font:{family:'Inter'}}}}, scales:{y:{beginAtZero:true,ticks:{color:'#64748b'},grid:{color:'rgba(148,163,184,0.08)'}},x:{ticks:{color:'#64748b'},grid:{display:false}}} };

  ngOnInit(): void { 
    this.loadAccounts();
    this.loadMonthly(); 
    this.loadYearly(); 
  }

  loadAccounts(): void {
    this.accountService.getAll().subscribe(res => {
      if (res.success && res.data) {
        const opts: SelectOption[] = [{ value: '', label: 'All Accounts' }];
        res.data.forEach(a => opts.push({ value: a.id, label: `${a.icon} ${a.name}` }));
        this.accountOptions.set(opts);
      }
    });
  }

  loadMonthly(): void {
    const month = +this.selectedMonth;
    const year = +this.selectedYear;
    const acc = this.selectedAccount || undefined;
    this.reportService.getMonthly(month, year, acc).subscribe(res => {
      if (res.success && res.data) { 
        this.monthly.set(res.data); 
        this.applyFilter();
      }
    });
  }

  setFilter(type: 'all'|'income'|'expense'): void {
    this.filterType.set(type);
    this.applyFilter();
  }

  applyFilter(): void {
    const data = this.monthly();
    if (data) {
      let filtered = data.categoryBreakdown;
      if (this.filterType() !== 'all') {
        filtered = data.categoryBreakdown.filter(c => c.type === this.filterType());
      }
      this.buildPie(filtered);
    }

    const yData = this.yearly();
    if (yData) {
      this.buildBar(yData);
    }
  }

  get filteredBreakdown(): CategoryBreakdown[] {
    const data = this.monthly();
    if (!data) return [];
    if (this.filterType() === 'all') return data.categoryBreakdown;
    return data.categoryBreakdown.filter(c => c.type === this.filterType());
  }

  loadYearly(): void {
    const year = +this.selectedYear;
    const acc = this.selectedAccount || undefined;
    this.reportService.getYearly(year, acc).subscribe(res => {
      if (res.success && res.data) { this.yearly.set(res.data); this.buildBar(res.data); }
    });
  }

  buildPie(data: CategoryBreakdown[]): void {
    this.pieData = { labels:data.map(c=>`${c.icon} ${c.name}`), datasets:[{data:data.map(c=>c.total),backgroundColor:data.map(c=>c.color||'#6366f1'),borderWidth:2,borderColor:'transparent'}] };
  }

  buildBar(data: YearlySummary): void {
    const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const datasets = [];
    
    if (this.filterType() === 'all' || this.filterType() === 'income') {
      datasets.push({
        label: 'Income',
        data: data.monthlyBreakdown.map(m => m.income),
        backgroundColor: 'rgba(16,185,129,0.6)',
        borderColor: '#10b981',
        borderWidth: 1,
        borderRadius: 6
      });
    }

    if (this.filterType() === 'all' || this.filterType() === 'expense') {
      datasets.push({
        label: 'Expenses',
        data: data.monthlyBreakdown.map(m => m.expenses),
        backgroundColor: 'rgba(244,63,94,0.6)',
        borderColor: '#f43f5e',
        borderWidth: 1,
        borderRadius: 6
      });
    }

    this.yearBarData = { labels: m, datasets };
  }

  maxTotal(): number { return Math.max(...(this.monthly()?.categoryBreakdown||[]).map(c=>c.total),1); }
  getPercent(c: CategoryBreakdown): number { return (c.total/this.maxTotal())*100; }
}
