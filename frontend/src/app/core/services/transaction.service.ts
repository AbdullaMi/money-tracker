import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Transaction, TransactionFilters, TransactionPayload } from '../models';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly url = `${environment.apiUrl}/transactions`;

  constructor(private http: HttpClient) {}

  getAll(filters: TransactionFilters = {}): Observable<ApiResponse<Transaction[]>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) params = params.set(k, String(v));
    });
    return this.http.get<ApiResponse<Transaction[]>>(this.url, { params });
  }

  getRecent(accountId?: string): Observable<ApiResponse<Transaction[]>> {
    let params = new HttpParams();
    if (accountId) params = params.set('account_id', accountId);
    return this.http.get<ApiResponse<Transaction[]>>(`${this.url}/recent`, { params });
  }

  create(payload: TransactionPayload): Observable<ApiResponse<Transaction>> {
    return this.http.post<ApiResponse<Transaction>>(this.url, payload);
  }

  update(id: string, payload: Partial<TransactionPayload>): Observable<ApiResponse<Transaction>> {
    return this.http.put<ApiResponse<Transaction>>(`${this.url}/${id}`, payload);
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
