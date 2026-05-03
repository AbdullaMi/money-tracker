import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, Category } from '../models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly url = `${environment.apiUrl}/categories`;

  constructor(private http: HttpClient) {}

  getAll(type?: 'income' | 'expense'): Observable<ApiResponse<Category[]>> {
    let params = new HttpParams();
    if (type) params = params.set('type', type);
    return this.http.get<ApiResponse<Category[]>>(this.url, { params });
  }

  create(payload: { name: string; type: 'income' | 'expense'; icon?: string; color?: string }): Observable<ApiResponse<Category>> {
    return this.http.post<ApiResponse<Category>>(this.url, payload);
  }

  delete(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}
