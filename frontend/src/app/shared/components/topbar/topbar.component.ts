import { Component, inject, output, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="topbar">
      <button class="btn btn-icon btn-ghost menu-btn" (click)="menuToggle.emit()" title="Toggle menu">
        <span class="icon">menu</span>
      </button>

      <div class="topbar-right">
        <div class="user-dropdown-container">
          <button class="user-profile-btn" (click)="dropdownOpen.set(!dropdownOpen())" [class.active]="dropdownOpen()">
            <div class="profile-info">
              <span class="greeting">Welcome back,</span>
              <span class="profile-name">{{ (auth.currentUser()?.full_name || 'User').split(' ')[0] }}</span>
            </div>
            <div class="profile-avatar">{{ initial() }}</div>
            <span class="icon chevron">expand_more</span>
          </button>

          <div class="dropdown-menu animate-scale" *ngIf="dropdownOpen()">
            <div class="dropdown-header">
              <span class="full-name">{{ auth.currentUser()?.full_name || 'User' }}</span>
              <span class="email">{{ auth.currentUser()?.email }}</span>
            </div>
            <div class="dropdown-divider"></div>
            <button class="dropdown-item" (click)="confirmLogout()">
              <span class="icon">logout</span>
              <span>Log out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      height: var(--topbar-h);
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 1.5rem;
      position: sticky;
      top: 0;
      z-index: 100;
      backdrop-filter: blur(12px);
    }

    .menu-btn {
      display: none;
      @media (max-width: 768px) { display: flex; }
    }

    .topbar-right {
      display: flex;
      align-items: center;
      margin-left: auto;
    }

    .user-dropdown-container {
      position: relative;
    }

    .user-profile-btn {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: transparent;
      border: none;
      padding: 0.375rem;
      border-radius: var(--r-sm);
      cursor: pointer;
      transition: var(--t);
      
      &:hover, &.active {
        background: var(--bg-card-hover);
      }
    }

    .profile-info {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      text-align: right;
      @media (max-width: 480px) { display: none; }
    }

    .greeting {
      font-size: 0.7rem;
      color: var(--text-3);
      line-height: 1;
      margin-bottom: 0.125rem;
    }

    .profile-name {
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text-1);
      line-height: 1;
    }

    .profile-avatar {
      width: 34px; height: 34px;
      border-radius: 50%;
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      color: #000;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.85rem; font-weight: 800;
      box-shadow: 0 2px 8px rgba(245,197,24,0.35);
      border: 2px solid transparent;
      transition: var(--t);
    }
    
    .user-profile-btn:hover .profile-avatar {
      border-color: rgba(245,197,24,0.5);
    }

    .chevron {
      color: var(--text-3);
      font-size: 1.25rem;
      transition: transform 0.2s;
    }
    .user-profile-btn.active .chevron {
      transform: rotate(180deg);
    }

    .dropdown-menu {
      position: absolute;
      top: calc(100% + 0.5rem);
      right: 0;
      width: 220px;
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--r);
      box-shadow: var(--shadow-xl), 0 8px 32px rgba(0,0,0,0.4);
      padding: 0.5rem 0;
      transform-origin: top right;
    }

    .dropdown-header {
      padding: 0.75rem 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      
      .full-name { font-weight: 600; font-size: 0.9rem; color: var(--text-1); }
      .email { font-size: 0.75rem; color: var(--text-3); word-break: break-all; }
    }

    .dropdown-divider {
      height: 1px;
      background: var(--border);
      margin: 0.25rem 0;
    }

    .dropdown-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
      padding: 0.625rem 1rem;
      background: transparent;
      border: none;
      color: var(--text-2);
      font-size: 0.875rem;
      font-family: inherit;
      cursor: pointer;
      transition: var(--t);
      text-align: left;
      
      .icon { font-size: 1.125rem; opacity: 0.7; transition: var(--t); }
      
      &:hover {
        background: var(--expense-bg);
        color: var(--expense);
        .icon { opacity: 1; }
      }
    }
  `],
})
export class TopbarComponent {
  menuToggle = output();
  auth = inject(AuthService);
  confirmService = inject(ConfirmService);
  dropdownOpen = signal(false);

  @HostListener('document:click', ['$event'])
  onClick(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-dropdown-container')) {
      this.dropdownOpen.set(false);
    }
  }

  initial(): string {
    const u = this.auth.currentUser();
    return (u?.full_name || u?.email || 'U').charAt(0).toUpperCase();
  }

  async confirmLogout() {
    this.dropdownOpen.set(false);
    const confirmed = await this.confirmService.confirm({
      title: 'Log out',
      message: 'Are you sure you want to log out of your account?',
      confirmText: 'Log Out',
      isDestructive: true
    });
    
    if (confirmed) {
      this.auth.logout();
    }
  }
}
