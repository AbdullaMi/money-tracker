import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Budget, BudgetStatus } from '../models';

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private readonly url = `${environment.apiUrl}/budgets`;

  constructor(private http: HttpClient) {}

  get(month: number, year: number, accountId?: string): Observable<ApiResponse<BudgetStatus>> {
    let params = new HttpParams().set('month', month).set('year', year);
    if (accountId) params = params.set('account_id', accountId);
    return this.http.get<ApiResponse<BudgetStatus>>(this.url, { params });
  }

  set(month: number, year: number, limit_amount: number): Observable<ApiResponse<Budget>> {
    return this.http.post<ApiResponse<Budget>>(this.url, { month, year, limit_amount });
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
