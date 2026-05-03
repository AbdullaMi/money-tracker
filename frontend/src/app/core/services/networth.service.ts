import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, NetWorthSummary, NetWorthAsset } from '../models';

@Injectable({ providedIn: 'root' })
export class NetWorthService {
  private readonly url = `${environment.apiUrl}/networth`;

  constructor(private http: HttpClient) {}

  getSummary(): Observable<ApiResponse<NetWorthSummary>> {
    return this.http.get<ApiResponse<NetWorthSummary>>(this.url);
  }

  getAssets(): Observable<ApiResponse<NetWorthAsset[]>> {
    return this.http.get<ApiResponse<NetWorthAsset[]>>(`${this.url}/assets`);
  }

  createAsset(payload: Partial<NetWorthAsset>): Observable<ApiResponse<NetWorthAsset>> {
    return this.http.post<ApiResponse<NetWorthAsset>>(`${this.url}/assets`, payload);
  }

  updateAsset(id: string, payload: Partial<NetWorthAsset>): Observable<ApiResponse<NetWorthAsset>> {
    return this.http.put<ApiResponse<NetWorthAsset>>(`${this.url}/assets/${id}`, payload);
  }

  deleteAsset(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.url}/assets/${id}`);
  }
}
