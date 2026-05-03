import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-left">
        <div class="brand">
          <div class="brand-mark">₹</div>
          <span class="brand-name">MoneyTrack</span>
        </div>
        <h1 class="hero-title">Take control of<br><span class="gradient-text">your finances</span></h1>
        <p class="hero-sub">Track every rupee, visualize your spending, and hit your savings goals with clarity.</p>
        <div class="features">
          <div class="feature" *ngFor="let f of features">
            <span class="feature-icon icon">{{ f.icon }}</span>
            <span>{{ f.label }}</span>
          </div>
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-card animate-scale">
          <div class="auth-card-header">
            <h2>Welcome back</h2>
            <p>Sign in to your account</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
            <div class="form-group">
              <label class="form-label">Email</label>
              <input class="form-input" type="email" formControlName="email"
                     placeholder="you@example.com" autocomplete="email" />
              <span class="form-error" *ngIf="form.get('email')?.touched && form.get('email')?.invalid">
                Enter a valid email
              </span>
            </div>

            <div class="form-group">
              <label class="form-label">Password</label>
              <div class="input-wrap">
                <input class="form-input" [type]="showPw() ? 'text' : 'password'"
                       formControlName="password" placeholder="Min 8 characters"
                       autocomplete="current-password" />
                <button type="button" class="eye-btn" tabindex="-1" (click)="togglePw()">
                  <span class="icon">{{ showPw() ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
            </div>

            <div class="error-banner" *ngIf="error()">
              <span class="icon">error_outline</span> {{ error() }}
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full"
                    [disabled]="form.invalid || loading()">
              <span class="icon" *ngIf="!loading()">login</span>
              <span *ngIf="loading()">Signing in…</span>
              <span *ngIf="!loading()">Sign In</span>
            </button>
          </form>

          <p class="auth-link">Don't have an account? <a routerLink="/auth/register">Create one</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1fr 1fr;
      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    /* ── Left panel ─── */
    .auth-left {
      background: linear-gradient(145deg, #060608 0%, #111108 50%, #060608 100%);
      padding: 3rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2rem;
      position: relative;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        top: -30%;
        left: -20%;
        width: 600px;
        height: 600px;
        background: radial-gradient(circle, rgba(245,197,24,0.08) 0%, transparent 70%);
        pointer-events: none;
      }
      &::after {
        content: '';
        position: absolute;
        bottom: -20%;
        right: -10%;
        width: 400px;
        height: 400px;
        background: radial-gradient(circle, rgba(255,159,28,0.06) 0%, transparent 70%);
        pointer-events: none;
      }

      @media (max-width: 900px) { display: none; }
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand-mark {
      width: 42px; height: 42px;
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.25rem; font-weight: 900; color: #000;
      box-shadow: 0 4px 20px rgba(245,197,24,0.4);
    }
    .brand-name { font-size: 1.25rem; font-weight: 800; color: #f9f9f9; }

    .hero-title {
      font-size: 2.5rem;
      font-weight: 900;
      line-height: 1.15;
      color: #f9f9f9;
    }
    .gradient-text {
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hero-sub { color: #9ca3af; font-size: 1.05rem; line-height: 1.6; max-width: 380px; }

    .features { display: flex; flex-direction: column; gap: 0.875rem; }
    .feature {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: #9ca3af;
      font-size: 0.9rem;
      .feature-icon { font-size: 1.25rem; color: #f5c518; }
    }

    /* ── Right panel ─── */
    .auth-right {
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }

    .auth-card {
      width: 100%;
      max-width: 400px;
    }

    .auth-card-header {
      margin-bottom: 2rem;
      h2 { font-size: 1.75rem; font-weight: 800; color: var(--text-1); }
      p { color: var(--text-2); margin-top: 0.375rem; }
    }

    .auth-form { display: flex; flex-direction: column; gap: 1.125rem; }

    .input-wrap { position: relative; }
    .input-wrap .form-input { padding-right: 2.75rem; }
    .eye-btn {
      position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%);
      background: none; border: none; cursor: pointer;
      color: var(--text-3); display: flex;
      &:hover { color: var(--text-1); }
    }

    .error-banner {
      display: flex; align-items: center; gap: 0.5rem;
      background: var(--expense-bg);
      border: 1px solid var(--expense-border);
      border-radius: var(--r-sm);
      padding: 0.75rem;
      color: var(--expense);
      font-size: 0.875rem;
      .icon { font-size: 1.125rem; flex-shrink: 0; }
    }

    .w-full { width: 100%; justify-content: center; }
    .auth-link {
      text-align: center;
      margin-top: 1.5rem;
      font-size: 0.875rem;
      color: var(--text-2);
      a { color: var(--primary); font-weight: 600; &:hover { text-decoration: underline; } }
    }
  `],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  showPw = signal(false);
  loading = signal(false);
  error = signal('');

  togglePw(): void { this.showPw.update(v => !v); }

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  features = [
    { icon: 'track_changes', label: 'Track income & expenses in real time' },
    { icon: 'pie_chart', label: 'Beautiful reports and spending insights' },
    { icon: 'savings', label: 'Set budgets and get smart alerts' },
    { icon: 'lock', label: 'Bank-grade security with Supabase RLS' },
  ];

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set('');
    const { email, password } = this.form.value;
    this.auth.login(email!, password!).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Welcome back!');
          this.router.navigate(['/dashboard']);
        } else {
          this.error.set(res.error || 'Login failed');
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.error || 'Something went wrong');
        this.loading.set(false);
      },
    });
  }
}
