import { Component, inject, signal, computed } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { TopbarComponent } from '../topbar/topbar.component';

interface NavItem { icon: string; label: string; route: string; }

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, TopbarComponent],
  template: `
    <div class="app-layout" [class.collapsed]="isCollapsed()">
      <!-- Sidebar -->
      <aside class="sidebar" [class.collapsed]="isCollapsed()" [class.mobile-open]="mobileOpen()">
        <!-- Logo -->
        <div class="sidebar-logo">
          <div class="logo-mark">
            <span>₹</span>
          </div>
          <span class="logo-text" *ngIf="!isCollapsed()">MoneyTrack</span>
          <button class="collapse-btn" (click)="toggleSidebar()" *ngIf="!isCollapsed()">
            <span class="icon">chevron_left</span>
          </button>
        </div>

        <!-- Expand button when collapsed -->
        <button class="expand-btn" *ngIf="isCollapsed()" (click)="toggleSidebar()">
          <span class="icon">chevron_right</span>
        </button>

        <!-- Nav -->
        <nav class="sidebar-nav">
          <a *ngFor="let item of navItems"
             [routerLink]="item.route"
             routerLinkActive="active"
             class="nav-item"
             [title]="isCollapsed() ? item.label : ''">
            <span class="icon nav-icon">{{ item.icon }}</span>
            <span class="nav-label" *ngIf="!isCollapsed()">{{ item.label }}</span>
          </a>
        </nav>

        <!-- Footer -->
        <div class="sidebar-footer">
          <div class="user-row" *ngIf="!isCollapsed()">
            <div class="user-avatar">{{ userInitial() }}</div>
            <div class="user-info">
              <span class="user-name">{{ auth.currentUser()?.full_name || 'User' }}</span>
              <span class="user-email">{{ auth.currentUser()?.email }}</span>
            </div>
          </div>
          <button class="btn btn-icon btn-ghost logout-btn" (click)="confirmLogout()" title="Logout">
            <span class="icon">logout</span>
          </button>
        </div>
      </aside>

      <!-- Mobile overlay -->
      <div class="overlay" *ngIf="mobileOpen()" (click)="mobileOpen.set(false)"></div>

      <!-- Main -->
      <div class="main-area">
        <app-topbar (menuToggle)="mobileOpen.set(!mobileOpen())" />
        <main class="page-content animate-in">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      min-height: 100vh;
      background: var(--bg);
    }

    /* ── Sidebar ───────────────────────────── */
    .sidebar {
      width: var(--sidebar-w);
      height: 100vh;
      background: var(--bg-sidebar);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      position: fixed;
      top: 0; left: 0; bottom: 0;
      z-index: 200;
      transition: width var(--t-slow);
      overflow: hidden;

      &.collapsed { width: var(--sidebar-collapsed-w); }
    }

    .sidebar-logo {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1.125rem 1rem;
      border-bottom: 1px solid var(--border);
      min-height: var(--topbar-h);
    }

    .logo-mark {
      width: 36px; height: 36px;
      border-radius: var(--r-sm);
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      display: flex; align-items: center; justify-content: center;
      color: #000;
      font-size: 1.125rem;
      font-weight: 900;
      flex-shrink: 0;
      box-shadow: 0 4px 16px rgba(245,197,24,0.35);
    }

    .logo-text {
      font-size: 1.1rem;
      font-weight: 800;
      background: linear-gradient(135deg, var(--text-1), var(--text-2));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      flex: 1;
      white-space: nowrap;
    }

    .collapse-btn, .expand-btn {
      background: var(--bg-input);
      border: 1px solid var(--border);
      border-radius: var(--r-sm);
      width: 28px; height: 28px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      color: var(--text-3);
      flex-shrink: 0;
      transition: var(--t);
      .icon { font-size: 1rem; }
      &:hover { border-color: var(--primary); color: var(--primary); }
    }

    .expand-btn {
      align-self: center;
      margin: 0.75rem auto;
    }

    /* ── Nav ───────────────────────────────── */
    .sidebar-nav {
      flex: 1;
      padding: 1rem 0.625rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      overflow-y: auto;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.6875rem 0.875rem;
      border-radius: var(--r-sm);
      color: var(--text-2);
      font-size: 0.875rem;
      font-weight: 500;
      transition: var(--t);
      white-space: nowrap;
      overflow: hidden;
      border: 1px solid transparent;

      .nav-icon { font-size: 1.25rem; flex-shrink: 0; }

      &:hover {
        background: var(--primary-subtle);
        color: var(--primary);
        border-color: rgba(245,197,24,0.15);
      }

      &.active {
        background: linear-gradient(135deg, rgba(245,197,24,0.12), rgba(255,159,28,0.08));
        color: var(--primary);
        border-color: rgba(245,197,24,0.2);
        font-weight: 700;
        .nav-icon { color: var(--primary); }
      }
    }

    /* ── Footer ────────────────────────────── */
    .sidebar-footer {
      padding: 0.75rem;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .user-row {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      flex: 1;
      overflow: hidden;
      min-width: 0;
    }

    .user-avatar {
      width: 34px; height: 34px;
      border-radius: 50%;
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      color: #000;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 0.8rem;
      flex-shrink: 0;
    }

    .user-info {
      display: flex; flex-direction: column;
      overflow: hidden; min-width: 0;
    }
    .user-name {
      font-size: 0.8rem; font-weight: 600;
      color: var(--text-1);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .user-email {
      font-size: 0.68rem; color: var(--text-3);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    .logout-btn { color: var(--text-3); flex-shrink: 0; &:hover { color: var(--expense); } }

    /* ── Main area ─────────────────────────── */
    .main-area {
      flex: 1;
      margin-left: var(--sidebar-w);
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      transition: margin-left var(--t-slow);
    }

    .app-layout.collapsed .main-area {
      margin-left: var(--sidebar-collapsed-w);
    }

    .page-content {
      flex: 1;
      padding: 1.75rem 2rem;
      max-width: 1400px;
      width: 100%;
      margin: 0 auto;
    }

    .overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.55);
      z-index: 199;
      backdrop-filter: blur(2px);
    }

    /* ── Mobile ────────────────────────────── */
    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
        &.mobile-open { transform: translateX(0); }
      }
      .main-area { margin-left: 0 !important; }
      .page-content { padding: 1.25rem 1rem; }
    }
  `],
})
export class SidebarComponent {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  confirmService = inject(ConfirmService);

  isCollapsed = signal(false);
  mobileOpen = signal(false);

  userInitial = computed(() => {
    const n = this.auth.currentUser()?.full_name || this.auth.currentUser()?.email || 'U';
    return n.charAt(0).toUpperCase();
  });

  navItems: NavItem[] = [
    { icon: 'dashboard', label: 'Dashboard', route: '/dashboard' },
    { icon: 'account_balance_wallet', label: 'Accounts', route: '/accounts' },
    { icon: 'swap_horiz', label: 'Transactions', route: '/transactions' },
    { icon: 'category', label: 'Categories', route: '/categories' },
    { icon: 'bar_chart', label: 'Reports', route: '/reports' },
    { icon: 'savings', label: 'Budget', route: '/budget' },
    { icon: 'trending_up', label: 'Investments', route: '/investments' },
    { icon: 'diamond', label: 'Net Worth', route: '/networth' },
  ];

  toggleSidebar(): void { this.isCollapsed.update(v => !v); }

  async confirmLogout() {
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
