import { Component, Input, forwardRef, HostListener, signal, ElementRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const SHORT_MONTH = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAY_LABELS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

@Component({
  selector: 'app-custom-datepicker',
  standalone: true,
  imports: [CommonModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CustomDatepickerComponent), multi: true }],
  template: `
    <div class="cdp-wrap">
      <button type="button" class="cdp-trigger" (click)="toggle()">
        <span class="cdp-cal-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
        </span>
        <span class="cdp-display" [class.has-value]="!!selectedDate">{{displayValue}}</span>
        <span class="cdp-clear" *ngIf="selectedDate" (click)="clear($event)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </span>
        <span class="cdp-chevron" [class.rotated]="isOpen()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </span>
      </button>

      <div class="cdp-panel" *ngIf="isOpen()">
        <div class="cdp-header">
          <button type="button" class="cdp-nav" (click)="prevMonth()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <span class="cdp-month-year">{{monthYearLabel}}</span>
          <button type="button" class="cdp-nav" (click)="nextMonth()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>

        <div class="cdp-day-labels">
          <span *ngFor="let d of dayLabels">{{d}}</span>
        </div>

        <div class="cdp-grid">
          <button type="button" class="cdp-day"
                  *ngFor="let day of calendarDays"
                  [class.empty]="!day"
                  [class.today]="isToday(day)"
                  [class.selected]="isSelected(day)"
                  [class.disabled]="isDisabled(day)"
                  [disabled]="!day || isDisabled(day)"
                  (click)="day && selectDay(day)">
            <span *ngIf="day">{{day.getDate()}}</span>
          </button>
        </div>

        <div class="cdp-footer">
          <button type="button" class="cdp-today-btn" (click)="goToday()" [disabled]="isTodayDisabled()">
            Today
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; position: relative; }
    .cdp-wrap { position: relative; }

    .cdp-trigger {
      width: 100%; display: flex; align-items: center; gap: 0.625rem;
      padding: 0.75rem 1rem;
      background: var(--bg-input);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      color: var(--text-1); font-family: var(--font); font-size: 0.9rem; font-weight: 500;
      cursor: pointer;
      transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease, border-radius 0.18s ease;
      text-align: left;
    }
    .cdp-trigger:hover { border-color: rgba(245,197,24,0.35); background: var(--bg-input-focus); }
    .cdp-wrap:has(.cdp-panel) .cdp-trigger {
      border-color: #f5c518;
      background: var(--bg-input-focus);
      box-shadow: 0 0 0 3px rgba(245,197,24,0.12);
      border-radius: 12px 12px 0 0;
    }

    .cdp-cal-icon { width: 16px; height: 16px; color: #f5c518; flex-shrink: 0; }
    .cdp-cal-icon svg { width: 100%; height: 100%; display: block; }
    .cdp-display { flex: 1; color: var(--text-3); }
    .cdp-display.has-value { color: var(--text-1); }
    .cdp-clear { width: 14px; height: 14px; color: var(--text-3); flex-shrink: 0; cursor: pointer; transition: color 0.15s; }
    .cdp-clear:hover { color: var(--expense); }
    .cdp-clear svg { width: 100%; height: 100%; display: block; }
    .cdp-chevron { width: 15px; height: 15px; color: #f5c518; flex-shrink: 0; transition: transform 0.2s ease; }
    .cdp-chevron svg { width: 100%; height: 100%; display: block; }
    .cdp-chevron.rotated { transform: rotate(180deg); }

    .cdp-panel {
      position: absolute; top: calc(100%); left: 0; z-index: 9999;
      width: 280px;
      background: #0e0e12;
      border: 1.5px solid #f5c518; border-top: 1px solid rgba(245,197,24,0.25);
      border-radius: 0 12px 12px 12px;
      box-shadow: 0 16px 48px rgba(0,0,0,0.85), 0 4px 20px rgba(245,197,24,0.12);
      padding: 0.875rem;
      animation: cdpDown 0.15s cubic-bezier(0.4,0,0.2,1);
    }
    @keyframes cdpDown { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }

    .cdp-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 0.75rem;
    }
    .cdp-nav {
      width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;
      background: rgba(245,197,24,0.08); border: 1px solid rgba(245,197,24,0.15);
      border-radius: 8px; cursor: pointer; color: #f5c518;
      transition: background 0.15s, border-color 0.15s;
    }
    .cdp-nav svg { width: 14px; height: 14px; display: block; }
    .cdp-nav:hover { background: rgba(245,197,24,0.18); border-color: rgba(245,197,24,0.4); }
    .cdp-month-year { font-size: 0.9rem; font-weight: 700; color: var(--text-1); letter-spacing: 0.01em; }

    .cdp-day-labels {
      display: grid; grid-template-columns: repeat(7, 1fr);
      margin-bottom: 0.375rem;
    }
    .cdp-day-labels span {
      text-align: center; font-size: 0.68rem; font-weight: 700;
      color: var(--text-3); text-transform: uppercase; letter-spacing: 0.05em;
      padding: 0.2rem 0;
    }

    .cdp-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }

    .cdp-day {
      aspect-ratio: 1; display: flex; align-items: center; justify-content: center;
      border-radius: 50%; border: none;
      font-family: var(--font); font-size: 0.8rem; font-weight: 500;
      color: var(--text-2); background: transparent; cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
      position: relative;
    }
    .cdp-day:hover:not(.disabled):not(.empty) {
      background: rgba(245,197,24,0.12); color: var(--text-1);
    }
    .cdp-day.today:not(.selected) {
      border: 2px solid rgba(245,197,24,0.6); color: #f5c518; font-weight: 700;
    }
    .cdp-day.selected {
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      color: #000; font-weight: 800;
      box-shadow: 0 2px 12px rgba(245,197,24,0.4);
    }
    .cdp-day.disabled { color: var(--text-3); opacity: 0.35; cursor: not-allowed; }
    .cdp-day.empty { pointer-events: none; }
    .cdp-day:disabled { cursor: default; }

    .cdp-footer { margin-top: 0.75rem; display: flex; justify-content: center; }
    .cdp-today-btn {
      padding: 0.375rem 1rem; border-radius: 99px;
      font-family: var(--font); font-size: 0.775rem; font-weight: 700;
      color: #f5c518; background: rgba(245,197,24,0.1);
      border: 1px solid rgba(245,197,24,0.25); cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .cdp-today-btn:hover:not(:disabled) { background: rgba(245,197,24,0.2); border-color: rgba(245,197,24,0.5); }
    .cdp-today-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  `]
})
export class CustomDatepickerComponent implements ControlValueAccessor {
  @Input() max?: string;
  @Input() placeholder = 'Pick a date';

  private el = inject(ElementRef);
  isOpen = signal(false);
  disabled = false;

  selectedDate: Date | null = null;
  viewYear = new Date().getFullYear();
  viewMonth = new Date().getMonth(); // 0-indexed

  dayLabels = DAY_LABELS;

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  get displayValue(): string {
    if (!this.selectedDate) return this.placeholder;
    return `${SHORT_MONTH[this.selectedDate.getMonth()]} ${this.selectedDate.getDate()}, ${this.selectedDate.getFullYear()}`;
  }

  get monthYearLabel(): string {
    return `${MONTH_NAMES[this.viewMonth]} ${this.viewYear}`;
  }

  get calendarDays(): (Date | null)[] {
    const first = new Date(this.viewYear, this.viewMonth, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
    const result: (Date | null)[] = [];
    for (let i = 0; i < first; i++) result.push(null);
    for (let d = 1; d <= daysInMonth; d++) result.push(new Date(this.viewYear, this.viewMonth, d));
    return result;
  }

  isToday(day: Date | null): boolean {
    if (!day) return false;
    const t = new Date();
    return day.getDate() === t.getDate() && day.getMonth() === t.getMonth() && day.getFullYear() === t.getFullYear();
  }

  isSelected(day: Date | null): boolean {
    if (!day || !this.selectedDate) return false;
    return day.getDate() === this.selectedDate.getDate() && day.getMonth() === this.selectedDate.getMonth() && day.getFullYear() === this.selectedDate.getFullYear();
  }

  isDisabled(day: Date | null): boolean {
    if (!day) return true;
    if (!this.max) return false;
    const [y, m, d] = this.max.split('-').map(Number);
    const maxDate = new Date(y, m - 1, d);
    return day > maxDate;
  }

  isTodayDisabled(): boolean {
    const t = new Date();
    return this.isDisabled(t);
  }

  prevMonth(): void {
    if (this.viewMonth === 0) { this.viewMonth = 11; this.viewYear--; }
    else this.viewMonth--;
  }

  nextMonth(): void {
    if (this.viewMonth === 11) { this.viewMonth = 0; this.viewYear++; }
    else this.viewMonth++;
  }

  selectDay(day: Date): void {
    this.selectedDate = day;
    const str = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
    this.onChange(str);
    this.isOpen.set(false);
  }

  goToday(): void {
    const t = new Date();
    this.viewYear = t.getFullYear();
    this.viewMonth = t.getMonth();
    this.selectDay(t);
  }

  clear(e: Event): void {
    e.stopPropagation();
    this.selectedDate = null;
    this.onChange('');
  }

  toggle(): void { if (!this.disabled) { this.isOpen.update(v => !v); this.onTouched(); } }

  writeValue(value: string): void {
    if (value) {
      const [y, m, d] = value.split('-').map(Number);
      this.selectedDate = new Date(y, m - 1, d);
      this.viewYear = y; this.viewMonth = m - 1;
    } else {
      this.selectedDate = null;
    }
  }
  registerOnChange(fn: any): void { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled = d; }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void { if (!this.el.nativeElement.contains(e.target)) this.isOpen.set(false); }
}
