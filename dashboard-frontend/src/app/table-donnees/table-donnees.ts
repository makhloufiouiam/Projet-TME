// src/app/table-donnees/table-donnees.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService, Anomalie } from '../api.service';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-table-donnees',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './table-donnees.html',
  styleUrls: ['./table-donnees.scss'],
})
export class TableDonneesComponent implements OnInit {
  private api = inject(ApiService); // Injection du service API
  anomalies: Anomalie[] = []; // Tableau des anomalies

  ngOnInit() {
    this.loadAnomalies(); // Chargement initial
  }

  // Fonction pour charger les anomalies depuis l'API
  loadAnomalies() {
  this.api.getAnomalies().subscribe({
    next: (data) => {
      // Parse chaque geometry si elle est une chaîne
      const parsed = data.map((a) => {
        return {
          ...a,
          geometry: typeof a.geometry === 'string' ? JSON.parse(a.geometry) : a.geometry
        };
      });

      console.log('✅ Anomalies reçues :', parsed);
      parsed.forEach((a, i) => console.log(`🔍 [${i}] geometry =`, a.geometry));

      this.anomalies = parsed;
    },
    error: (err) => {
      console.error('❌ Erreur lors du chargement des anomalies :', err);
    }
  });
}
  getCoords(geometry: any): { lat: number; lon: number } | null {
  if (!geometry || !geometry.coordinates) return null;

  switch (geometry.type) {
    case 'Point':
      if (Array.isArray(geometry.coordinates) && geometry.coordinates.length >= 2) {
        return { lon: geometry.coordinates[0], lat: geometry.coordinates[1] };
      }
      break;

    case 'LineString':
      if (
        Array.isArray(geometry.coordinates) &&
        geometry.coordinates.length > 0 &&
        Array.isArray(geometry.coordinates[0]) &&
        geometry.coordinates[0].length >= 2
      ) {
        return { lon: geometry.coordinates[0][0], lat: geometry.coordinates[0][1] };
      }
      break;

    case 'Polygon':
      if (
        Array.isArray(geometry.coordinates) &&
        geometry.coordinates.length > 0 &&
        Array.isArray(geometry.coordinates[0]) &&
        geometry.coordinates[0].length > 0 &&
        Array.isArray(geometry.coordinates[0][0]) &&
        geometry.coordinates[0][0].length >= 2
      ) {
        return { lon: geometry.coordinates[0][0][0], lat: geometry.coordinates[0][0][1] };
      }
      break;

    default:
      return null;
  }

  return null;
}

  // Supprimer une anomalie avec confirmation
  deleteAnomalie(id: number) {
    if (confirm('Confirmer la suppression ?')) {
      this.api.deleteAnomalie(id).subscribe(() => this.loadAnomalies());
    }
  }

  // Rediriger vers l'édition d'une anomalie
  editAnomalie(id: number) {
    alert(`Rediriger vers le formulaire pour modifier l’anomalie ${id}`);
    // Ou bien utiliser un routeur : this.router.navigate([`/modifier/${id}`]);
  }
}

