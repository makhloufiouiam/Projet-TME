// src/app/api.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Anomalie {
  id: number;
  titre: string;
  description: string;
  date: string;
  geometry: any; 
}


@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private baseUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) {}

  getAnomalies(): Observable<Anomalie[]> {
    return this.http.get<Anomalie[]>(`${this.baseUrl}/anomalies`);
  }

  deleteAnomalie(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/anomalies/${id}`);
  }
  addAnomalie(anomalie: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/anomalies`, anomalie);
  }
  updateAnomalie(id: number, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/anomalies?id=${id}`, data);
  }
  getDistance(id1: number, id2: number): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/anomalies/distance-entre?id1=${id1}&id2=${id2}`);
  }
  getLongueur(id: number): Observable<{ longueur: number }> {
    return this.http.get<{ longueur: number }>(`${this.baseUrl}/anomalies/longueur?id=${id}`);
  }
  getAire(id: number): Observable<{ aire: number }> {
    return this.http.get<{ aire: number }>(`${this.baseUrl}/anomalies/aire?id=${id}`);
  }
  getPerimetre(id: number): Observable<{ perimetre: number }> {
    return this.http.get<{ perimetre: number }>(`${this.baseUrl}/anomalies/perimetre?id=${id}`);
  }
  getIntersections(): Observable<any[]> {
  return this.http.get<any[]>(`${this.baseUrl}/anomalies/intersections`);
  }
  getVoisinage(id: number, distance: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/anomalies/proche?id=${id}&distance=${distance}`);
  }
  getBuffer(id: number, distance: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/anomalies/buffer?id=${id}&distance=${distance}`);
  }
  




}


