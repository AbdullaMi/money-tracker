import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Investment } from '../models';

@Injectable({ providedIn: 'root' })
export class InvestmentService {
  private readonly url = `${environment.apiUrl}/investments`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<ApiResponse<{ investments: Investment[]; summary: any }>> {
    return this.http.get<ApiResponse<{ investments: Investment[]; summary: any }>>(this.url);
  }

  create(payload: Partial<Investment>): Observable<ApiResponse<Investment>> {
    return this.http.post<ApiResponse<Investment>>(this.url, payload);
  }

  update(id: string, payload: Partial<Investment>): Observable<ApiResponse<Investment>> {
    return this.http.put<ApiResponse<Investment>>(`${this.url}/${id}`, payload);
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
