import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

function passwordMatch(c: AbstractControl): ValidationErrors | null {
  return c.get('password')?.value === c.get('confirm')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-left">
        <div class="brand">
          <div class="brand-mark">₹</div>
          <span class="brand-name">MoneyTrack</span>
        </div>
        <h1 class="hero-title">Your money,<br><span class="gradient-text">under control</span></h1>
        <p class="hero-sub">Join thousands managing their finances smarter. Free forever.</p>
        <div class="steps">
          <div class="step" *ngFor="let s of steps; let i = index">
            <div class="step-num">{{ i + 1 }}</div>
            <span>{{ s }}</span>
          </div>
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-card animate-scale">
          <div class="auth-card-header">
            <h2>Create account</h2>
            <p>Start your financial journey today</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input class="form-input" type="text" formControlName="full_name"
                     placeholder="Abdul Rahman" autocomplete="name" />
            </div>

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
                       autocomplete="new-password" />
                <button type="button" class="eye-btn" tabindex="-1" (click)="togglePw()">
                  <span class="icon">{{ showPw() ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Confirm Password</label>
              <input class="form-input" type="password" formControlName="confirm"
                     placeholder="Repeat password" autocomplete="new-password" />
              <span class="form-error" *ngIf="form.errors?.['mismatch'] && form.get('confirm')?.touched">
                Passwords don't match
              </span>
            </div>

            <div class="error-banner" *ngIf="error()">
              <span class="icon">error_outline</span> {{ error() }}
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full"
                    [disabled]="form.invalid || loading()">
              <span class="icon" *ngIf="!loading()">person_add</span>
              <span>{{ loading() ? 'Creating account…' : 'Create Account' }}</span>
            </button>
          </form>

          <p class="auth-link">Already have an account? <a routerLink="/auth/login">Sign in</a></p>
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

    .auth-left {
      background: linear-gradient(145deg, #060608 0%, #0e0e08 50%, #060608 100%);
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
        background: radial-gradient(circle, rgba(245,197,24,0.07) 0%, transparent 70%);
        pointer-events: none;
      }
      &::after {
        content: '';
        position: absolute;
        bottom: -20%;
        right: -10%;
        width: 400px;
        height: 400px;
        background: radial-gradient(circle, rgba(255,159,28,0.05) 0%, transparent 70%);
        pointer-events: none;
      }
      @media (max-width: 900px) { display: none; }
    }

    .brand { display: flex; align-items: center; gap: 0.75rem; }
    .brand-mark {
      width: 42px; height: 42px;
      background: linear-gradient(135deg, #f5c518, #ff9f1c);
      border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.25rem; font-weight: 900; color: #000;
      box-shadow: 0 4px 20px rgba(245,197,24,0.4);
    }
    .brand-name { font-size: 1.25rem; font-weight: 800; color: #f9f9f9; }

    .hero-title { font-size: 2.5rem; font-weight: 900; line-height: 1.15; color: #f9f9f9; }
    .gradient-text {
      background: linear-gradient(135deg, #f5c518, #22c55e);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hero-sub { color: #9ca3af; font-size: 1.05rem; line-height: 1.6; }

    .steps { display: flex; flex-direction: column; gap: 1rem; }
    .step {
      display: flex; align-items: center; gap: 1rem;
      color: #94a3b8; font-size: 0.9rem;
    }
    .step-num {
      width: 28px; height: 28px;
      border-radius: 50%;
      background: rgba(245,197,24,0.1);
      border: 1px solid rgba(245,197,24,0.3);
      color: #f5c518;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.78rem; font-weight: 700;
      flex-shrink: 0;
    }

    .auth-right {
      background: var(--bg);
      display: flex; align-items: center; justify-content: center;
      padding: 2rem;
    }

    .auth-card { width: 100%; max-width: 420px; }

    .auth-card-header {
      margin-bottom: 2rem;
      h2 { font-size: 1.75rem; font-weight: 800; color: var(--text-1); }
      p { color: var(--text-2); margin-top: 0.375rem; }
    }

    .auth-form { display: flex; flex-direction: column; gap: 1rem; }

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
      background: var(--expense-bg); border: 1px solid var(--expense-border);
      border-radius: var(--r-sm); padding: 0.75rem;
      color: var(--expense); font-size: 0.875rem;
      .icon { font-size: 1.125rem; flex-shrink: 0; }
    }

    .w-full { width: 100%; justify-content: center; }
    .auth-link {
      text-align: center; margin-top: 1.5rem;
      font-size: 0.875rem; color: var(--text-2);
      a { color: var(--primary); font-weight: 600; &:hover { text-decoration: underline; } }
    }
  `],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  showPw = signal(false);
  loading = signal(false);
  error = signal('');

  form = this.fb.group({
    full_name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirm: ['', Validators.required],
  }, { validators: passwordMatch });

  togglePw(): void { this.showPw.update(v => !v); }

  steps = [
    'Create your free account',
    'Add income and expense transactions',
    'Set budgets and track progress',
    'Get insights with beautiful charts',
  ];

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set('');
    const { email, password, full_name } = this.form.value;
    this.auth.register(email!, password!, full_name!).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Account created! Welcome!');
          this.router.navigate(['/dashboard']);
        } else {
          this.error.set(res.error || 'Registration failed');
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
