import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, MonthlySummary, YearlySummary, DashboardSummary } from '../models';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly url = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  getMonthly(month: number, year: number, accountId?: string): Observable<ApiResponse<MonthlySummary>> {
    let params = new HttpParams().set('month', month).set('year', year);
    if (accountId) params = params.set('account_id', accountId);
    return this.http.get<ApiResponse<MonthlySummary>>(`${this.url}/monthly`, { params });
  }

  getYearly(year: number, accountId?: string): Observable<ApiResponse<YearlySummary>> {
    let params = new HttpParams().set('year', year);
    if (accountId) params = params.set('account_id', accountId);
    return this.http.get<ApiResponse<YearlySummary>>(`${this.url}/yearly`, { params });
  }

  getDashboardSummary(accountId?: string): Observable<ApiResponse<DashboardSummary>> {
    let params = new HttpParams();
    if (accountId) params = params.set('account_id', accountId);
    return this.http.get<ApiResponse<DashboardSummary>>(`${this.url}/summary`, { params });
  }
}
