import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardComponent } from './dashboard/dashboard';
import { TableDonneesComponent } from './table-donnees/table-donnees';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DashboardComponent, TableDonneesComponent],
  template: `
    <div style="display: flex; height: 100vh; font-family: Arial, sans-serif;">
  <nav
    style="
      width: 220px;
      background: #2c3e50;
      color: white;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      align-items: center;         /* ✅ centrer horizontalement */
      
      height: 100vh; /* ✅ ajoute ceci */
    "
  >
    <h2 style="margin-bottom: 2rem;">Menu</h2>

    <button
      class="menu-button"
      [class.active]="view === 'dashboard'"
      (click)="view = 'dashboard'"
    >
      Carte interactive
    </button>

    <button
      class="menu-button"
      [class.active]="view === 'table'"
      (click)="view = 'table'"
    >
      Table données
    </button>
  </nav>

  <main style="flex: 1; padding: 2rem; background-color: #f5f7fa; overflow: auto;">
    <app-dashboard [hidden]="view !== 'dashboard'"></app-dashboard>
    <app-table-donnees [hidden]="view !== 'table'"></app-table-donnees>
  </main>

  <style>
    .menu-button {
      width: 100%;
      padding: 12px;
      margin-bottom: 1rem;
      font-size: 16px;
      background-color: transparent;
      border: 2px solid #ecf0f1;
      color: white;
      border-radius: 8px;
      cursor: pointer;
      transition: background-color 0.3s ease, color 0.3s ease;
    }

    .menu-button:hover {
      background-color: #34495e;
      color: #ecf0f1;
    }

    .menu-button.active {
      background-color: rgb(26, 129, 188);
      border-color: rgb(26, 129, 188);
      color: white;
    }
  </style>
</div>

  `
})
export class App {
  view = 'dashboard';
}






