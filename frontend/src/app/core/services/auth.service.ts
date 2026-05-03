import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User, ApiResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'mt_token';
  private readonly USER_KEY = 'mt_user';

  private _currentUser = signal<User | null>(this.loadUser());
  public currentUser = this._currentUser.asReadonly();
  public isAuthenticated = computed(() => !!this._currentUser() && !!this.getToken());
  private _isSessionExpired = signal(false);
  public isSessionExpired = this._isSessionExpired.asReadonly();

  constructor(private http: HttpClient, private router: Router) {}

  register(email: string, password: string, full_name: string): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${environment.apiUrl}/auth/register`, { email, password, full_name })
      .pipe(tap((res) => res.success && res.data && this.setSession(res.data)));
  }

  login(email: string, password: string): Observable<ApiResponse<AuthResponse>> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap((res) => res.success && res.data && this.setSession(res.data)));
  }

  verifyPassword(password: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${environment.apiUrl}/auth/verify-password`, { password });
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this._currentUser.set(null);
    this._isSessionExpired.set(false);
    this.router.navigate(['/auth/login']);
  }

  notifySessionExpired(): void {
    if (this._isSessionExpired()) return;
    this._isSessionExpired.set(true);
    this.logout();
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private setSession(authData: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, authData.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(authData.user));
    this._currentUser.set(authData.user);
  }

  private loadUser(): User | null {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
