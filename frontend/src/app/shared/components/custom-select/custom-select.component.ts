import { Component, Input, forwardRef, HostListener, signal, ElementRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';

export interface SelectOption { value: any; label: string; icon?: string; }

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [CommonModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CustomSelectComponent), multi: true }],
  template: `
    <div class="cs-wrap" [class.open]="isOpen()" [class.cs-disabled]="disabled">
      <button class="cs-trigger" type="button" (click)="toggle()">
        <span class="cs-value">
          <span *ngIf="selectedIcon" class="cs-icon-prefix">{{selectedIcon}}</span>
          <span class="cs-label-text">{{selectedLabel}}</span>
        </span>
        <span class="cs-chevron" [class.rotated]="isOpen()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </span>
      </button>
      <div class="cs-panel" *ngIf="isOpen()">
        <div class="cs-panel-inner">
          <button type="button" class="cs-option"
                  *ngFor="let opt of options"
                  [class.selected]="isSelected(opt.value)"
                  (click)="select(opt.value)">
            <span *ngIf="opt.icon" class="cs-opt-icon">{{opt.icon}}</span>
            <span class="cs-opt-label">{{opt.label}}</span>
            <span class="cs-check" *ngIf="isSelected(opt.value)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; position: relative; }
    .cs-wrap { position: relative; }

    .cs-trigger {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
      padding: 0.75rem 1rem;
      background: var(--bg-input);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      color: var(--text-1);
      font-family: var(--font); font-size: 0.9rem; font-weight: 500;
      cursor: pointer;
      transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease, border-radius 0.18s ease;
      text-align: left;
    }
    .cs-trigger:hover { border-color: rgba(245,197,24,0.35); background: var(--bg-input-focus); }
    .cs-wrap.open .cs-trigger {
      border-color: #f5c518;
      background: var(--bg-input-focus);
      box-shadow: 0 0 0 3px rgba(245,197,24,0.12);
      border-radius: 12px 12px 0 0;
    }

    .cs-value { display: flex; align-items: center; gap: 0.5rem; flex: 1; min-width: 0; }
    .cs-icon-prefix { font-size: 1.05rem; flex-shrink: 0; }
    .cs-label-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .cs-chevron { width: 16px; height: 16px; color: #f5c518; flex-shrink: 0; transition: transform 0.2s ease; }
    .cs-chevron svg { width: 100%; height: 100%; display: block; }
    .cs-chevron.rotated { transform: rotate(180deg); }

    .cs-panel {
      position: absolute; top: calc(100% - 0px); left: 0; right: 0; z-index: 9999;
      background: #0e0e12;
      border: 1.5px solid #f5c518; border-top: 1px solid rgba(245,197,24,0.25);
      border-radius: 0 0 12px 12px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.8), 0 4px 20px rgba(245,197,24,0.12);
      animation: csDown 0.15s cubic-bezier(0.4,0,0.2,1);
      overflow: hidden;
    }
    @keyframes csDown { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }

    .cs-panel-inner { max-height: 260px; overflow-y: auto; padding: 0.375rem; }
    .cs-panel-inner::-webkit-scrollbar { width: 4px; }
    .cs-panel-inner::-webkit-scrollbar-track { background: transparent; }
    .cs-panel-inner::-webkit-scrollbar-thumb { background: rgba(245,197,24,0.3); border-radius: 4px; }

    .cs-option {
      display: flex; align-items: center; gap: 0.625rem;
      width: 100%; padding: 0.6rem 0.875rem;
      border-radius: 8px;
      font-family: var(--font); font-size: 0.875rem; font-weight: 500;
      color: var(--text-2);
      background: transparent; border: none;
      cursor: pointer; transition: background 0.1s ease, color 0.1s ease;
      text-align: left;
    }
    .cs-option:hover { background: rgba(245,197,24,0.08); color: var(--text-1); }
    .cs-option.selected { background: rgba(245,197,24,0.13); color: #f5c518; font-weight: 600; }
    .cs-option.selected:hover { background: rgba(245,197,24,0.2); }

    .cs-opt-icon { font-size: 1rem; flex-shrink: 0; }
    .cs-opt-label { flex: 1; }
    .cs-check { width: 14px; height: 14px; color: #f5c518; flex-shrink: 0; margin-left: auto; }
    .cs-check svg { width: 100%; height: 100%; display: block; }

    .cs-disabled .cs-trigger { opacity: 0.45; cursor: not-allowed; }
  `]
})
export class CustomSelectComponent implements ControlValueAccessor {
  @Input() options: SelectOption[] = [];
  @Input() placeholder = 'Select…';

  private el = inject(ElementRef);
  isOpen = signal(false);
  selectedValue: any = null;
  disabled = false;

  private onChange: (v: any) => void = () => {};
  private onTouched: () => void = () => {};

  get selectedLabel(): string {
    const opt = this.options.find(o => String(o.value) === String(this.selectedValue));
    return opt?.label ?? this.placeholder;
  }
  get selectedIcon(): string | undefined {
    return this.options.find(o => String(o.value) === String(this.selectedValue))?.icon;
  }

  isSelected(val: any): boolean { return String(val) === String(this.selectedValue); }

  writeValue(v: any): void { this.selectedValue = v; }
  registerOnChange(fn: any): void { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled = d; }

  toggle(): void { if (!this.disabled) { this.isOpen.update(v => !v); this.onTouched(); } }

  select(value: any): void { this.selectedValue = value; this.onChange(value); this.isOpen.set(false); }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void { if (!this.el.nativeElement.contains(e.target)) this.isOpen.set(false); }
}
