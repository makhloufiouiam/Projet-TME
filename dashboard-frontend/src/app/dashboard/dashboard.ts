import { Component, AfterViewInit } from '@angular/core';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import XYZ from 'ol/source/XYZ';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import Draw from 'ol/interaction/Draw';
import GeoJSON from 'ol/format/GeoJSON';
import { Style, Fill, Stroke, Circle as CircleStyle , Text} from 'ol/style';
import { fromLonLat, toLonLat } from 'ol/proj';
import { ApiService } from '../api.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { getCenter } from 'ol/extent';
import Geometry from 'ol/geom/Geometry';
import Feature from 'ol/Feature';
import { Point, Polygon, LineString } from 'ol/geom';




@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
})
export class DashboardComponent implements AfterViewInit {
  
  //  MAP 
  map!: Map;
  vectorSource = new VectorSource();
  draw!: Draw;
  activeDrawType: 'Point' | 'LineString' | 'Polygon' | 'Circle' | null = null;
  skipNextClick = false;

  //   FORMULAIRE
  formData = { titre: '', description: '', date: '' };
  formVisible = false;
  drawnGeometry: any = null;
  lastDrawnFeature: any = null;

  //  POPUP 
  selectedType: 'Point' | 'LineString' | 'Polygon' | 'Circle' = 'Point';
  popupVisible = false;
  popupPosition: [number, number] = [0, 0];
  popupData: any = null;
  editMode = false;

  //  MESURES 
  longueur?: number | string;
  aire?: number | string;
  perimetre?: number | string;
  isLoadingLongueur = false;
  isLoadingAire = false;
  isLoadingPerimetre = false;

  //  ANOMALIES 
  anomalies: any[] = [];

  //  DISTANCE 
  selectedId1: number | null = null;
  selectedId2: number | null = null;
  distanceResult: number | null = null;
  activePopupType: 'form' | 'distance' | null = null;
  distanceLineFeature?: any;

  // INTERSECTIONS 
  intersections: any[] = [];
  highlightLayer?: VectorLayer<VectorSource>;

  //  VOISINAGE 
  anomaliesVoisines: any[] = [];
  afficherVoisinage = false;
  selectedAnomalieId: number | null = null;
  distanceVoisinage: number = 100;

  //  BUFFER 
  bufferId!: number;
  bufferDistance!: number;
  bufferLayer?: VectorLayer<VectorSource>;

  //  OUTILS ACTIFS 
  activeTool: 'drawing' | 'distance' | 'intersection' | 'voisinage' | 'buffer' | 'filtrage' | null = null;

  private drawInteraction: Draw | null = null;
  
  



  

 

  constructor(private api: ApiService) {}

  
  // 🔄 INITIALISATION
   

  ngAfterViewInit(): void {
    this.initMap();
    this.loadAnomalies();
    console.log('Features:', this.vectorSource.getFeatures());
this.vectorSource.getFeatures().forEach(f => {
  console.log('Titre:', f.get('titre')); // 🔍 Ce qui compte
});
  }

  
  
   initMap(): void {
    const vectorLayer = new VectorLayer({
  source: this.vectorSource,
  style: (feature) => {
    const geometry = feature.getGeometry();
    const titre = feature.get('titre') || '';

    return new Style({
      stroke: new Stroke({
        color: '#2980b9',
        width: 2,
      }),
      fill: new Fill({
        color: 'rgba(52,152,219,0.3)',
      }),
      image: new CircleStyle({
        radius: 6,
        fill: new Fill({ color: '#e74c3c' }),
        stroke: new Stroke({ color: '#fff', width: 2 }),
      }),
      text: new Text({
        text: titre,
        font: '14px Calibri,sans-serif',
        fill: new Fill({ color: '#000' }),
        stroke: new Stroke({ color: '#fff', width: 3 }),
        offsetY: -15,
      }),
    });
  },
});

  
    this.map = new Map({
      target: 'map',
      layers: [
        new TileLayer({
          source: new XYZ({
            url: 'http://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
          }),
        }),
        vectorLayer,
      ],
      view: new View({
        center: fromLonLat([-5.504, 35.888]),
        zoom: 13,
      }),
    });
   
    

    // Gérer le clic sur les entités
    this.map.on('singleclick', (evt) => {
      if (this.draw || this.activeDrawType) return;
      if (this.skipNextClick) {
        this.skipNextClick = false;
        return;
      }

      let found = false;

      this.map.forEachFeatureAtPixel(evt.pixel, (feature) => {
        const props = feature.getProperties();
        const geom = feature.getGeometry();

        if (geom instanceof Geometry) {
          const geojson = new GeoJSON().writeGeometryObject(geom, {
            featureProjection: 'EPSG:3857',
            dataProjection: 'EPSG:4326'
          });

          const coords = (() => {
            if (geojson.type === 'Point') return geojson.coordinates;
            if (geojson.type === 'LineString' || geojson.type === 'Polygon') {
              const extent = geom.getExtent();
              const center3857 = getCenter(extent);
              return toLonLat(center3857);
            }
            return [0, 0];
          })();

          this.popupData = {
            id: props['id'],
            titre: props['name'],
            description: props['description'],
            image: '',
            type: geojson.type,
            srid: 4326,
            longitude: coords[0].toFixed(6),
            latitude: coords[1].toFixed(6)
          };

          this.fetchMeasures(props['id'], geojson.type);
          
           this.popupPosition = evt.pixel as [number, number];
           this.popupVisible = true;

          found = true;
        }
        return true;
      });

      if (!found) {
        this.popupVisible = false;
        this.popupData = null;
        this.longueur = undefined;
        this.aire = undefined;
        this.perimetre = undefined;
        
      }
    });

    this.map.on('pointermove', (evt) => {
      const hit = this.map.hasFeatureAtPixel(evt.pixel);
      const element = this.map.getTargetElement();
      element.style.cursor = hit ? 'pointer' : '';
    });
  }

  /** Charge les anomalies depuis l'API et les affiche sur la carte */
  loadAnomalies(): void {
    this.api.getAnomalies().subscribe((anomalies) => {
      const features = anomalies
        .filter((a) => a.geometry)
        .flatMap((a) =>
          new GeoJSON().readFeature(
            {
              type: 'Feature',
              geometry: typeof a.geometry === 'string' ? JSON.parse(a.geometry) : a.geometry,
              properties: {
                name : a.titre,   
                  
                titre: a.titre,
                description: a.description,
                date: a.date,
                id: a.id
              },
            },
            {
              dataProjection: 'EPSG:4326',
              featureProjection: 'EPSG:3857',
            }
          )
        );

      this.vectorSource.clear();
      this.vectorSource.addFeatures(features);
      this.anomalies = anomalies;
    });
  }

  
  // DESSIN & FORMULAIRE
  

  /** Active ou désactive l'interaction de dessin */
  toggleDraw(type: 'Point' | 'LineString' | 'Polygon' | 'Circle') {
    if (this.activeDrawType === type) {
      this.stopDrawing();
    } else {
      this.stopDrawing();
      this.activeDrawType = type;
      this.selectedType = type;
      this.initDrawInteraction();
    }
  }

  /** Initialise l'interaction de dessin */
  initDrawInteraction(): void {
    if (this.draw) {
      this.map.removeInteraction(this.draw);
      this.skipNextClick = true;
    }

    this.draw = new Draw({
      source: this.vectorSource,
      type: this.selectedType,
    });

    this.map.addInteraction(this.draw);

    this.draw.on('drawend', (event) => {
      const geometry = event.feature.getGeometry();
      if (geometry) {
        const geojson = new GeoJSON().writeGeometryObject(geometry, {
          featureProjection: 'EPSG:3857',
          dataProjection: 'EPSG:4326',
        });

        this.lastDrawnFeature = event.feature;
        this.drawnGeometry = geojson;
        this.formVisible = true;
        this.popupVisible = false;
        this.skipNextClick = true;

        this.map.removeInteraction(this.draw);
      }
    });
  }

  /** Arrête le dessin actif */
  stopDrawing(): void {
    if (this.draw) {
      this.map.removeInteraction(this.draw);
      this.draw = undefined!;
    }
    this.activeDrawType = null;
  }

  /** Soumet une anomalie dessinée au backend */
  submitAnomalie(): void {
    const { titre, description } = this.formData;

    this.api.addAnomalie({
      titre,
      description,
      geometry: this.drawnGeometry,
      date: new Date().toISOString(),
    }).subscribe(() => {
      this.formVisible = false;
      this.formData = { titre: '', description: '', date: '' };
      this.drawnGeometry = null;
      this.vectorSource.clear();
      this.loadAnomalies();
      this.initDrawInteraction();
    });
  }

  /** Annule la création d’une anomalie */
  cancel(): void {
    this.formVisible = false;
    this.formData = { titre: '', description: '', date: '' };
    this.drawnGeometry = null;

    if (this.lastDrawnFeature) {
      this.vectorSource.removeFeature(this.lastDrawnFeature);
      this.lastDrawnFeature = null;
    }

    this.initDrawInteraction();
  }

  
  //  ÉDITION
  

  /** Enregistre les modifications apportées à une anomalie */
  saveEdit(): void {
    console.log('saveEdit() appelé', this.popupData);

    const data = {
      titre: this.popupData.titre,
      description: this.popupData.description,
    };

    this.api.updateAnomalie(this.popupData.id, data).subscribe(() => {
      this.editMode = false;
      this.loadAnomalies();
      this.popupVisible = false;
    });
  }
  cancelEdit(): void {
     this.editMode = false;
     this.popupVisible = true; // revenir à l'affichage normal de la popup
     this.loadAnomalies(); // recharge si besoin
   }

  
  //  MESURES & CALCULS
  

  /** Récupère longueur, aire ou périmètre en fonction du type de géométrie */
  fetchMeasures(id: number, geomType: string): void {
    this.longueur = this.aire = this.perimetre = undefined;
    this.isLoadingLongueur = this.isLoadingAire = this.isLoadingPerimetre = false;

    if (geomType === 'LineString') {
      this.isLoadingLongueur = true;
      this.api.getLongueur(id).subscribe({
        next: (res) => {
          this.longueur = Number(res?.longueur);
          this.isLoadingLongueur = false;
        },
        error: () => this.isLoadingLongueur = false
      });
    } else if (geomType === 'Polygon') {
      this.isLoadingAire = true;
      this.api.getAire(id).subscribe({
        next: (res) => {
          this.aire = Number(res?.aire);
          this.isLoadingAire = false;
        },
        error: () => this.isLoadingAire = false
      });

      this.isLoadingPerimetre = true;
      this.api.getPerimetre(id).subscribe({
        next: (res) => {
          this.perimetre = Number(res?.perimetre);
          this.isLoadingPerimetre = false;
        },
        error: () => this.isLoadingPerimetre = false
      });
    }
  }

  /** Calcule la distance entre deux anomalies sélectionnées */
  calculerDistance(): void {
  const id1 = Number(this.selectedId1);
  const id2 = Number(this.selectedId2);

  if (!id1 || !id2 || id1 === id2) {
    alert("⚠️ Veuillez sélectionner deux points différents.");
    return;
  }

  const feature1 = this.vectorSource.getFeatures().find(f => f.get('id') === id1);
  const feature2 = this.vectorSource.getFeatures().find(f => f.get('id') === id2);

  if (!feature1 || !feature2) {
    alert("⚠️ Impossible de trouver les entités sélectionnées.");
    return;
  }

  const geom1 = feature1.getGeometry();
  const geom2 = feature2.getGeometry();

  if (!geom1 || !geom2 || geom1.getType() !== 'Point' || geom2.getType() !== 'Point') {
    alert("⚠️ La distance n’est affichée qu’entre deux points.");
    return;
  }

  const coords1 = (geom1 as Point).getCoordinates();
  const coords2 = (geom2 as Point).getCoordinates();
  // Supprimer ancienne ligne s’il y en a une
  if (this.distanceLineFeature) {
    this.vectorSource.removeFeature(this.distanceLineFeature);
    this.distanceLineFeature = undefined;
  }

  // Créer une ligne entre les deux points
  const line = new LineString([coords1, coords2]);
  this.distanceLineFeature = new Feature({
    geometry: line
  });

  this.distanceLineFeature.setStyle(
    new Style({
      stroke: new Stroke({
        color: '#27ae60',
        width: 3,
        lineDash: [10, 10],
      }),
    })
  );


  this.vectorSource.addFeature(this.distanceLineFeature);
  const extent = line.getExtent();
  const center = getCenter(extent);
  this.map.getView().setCenter(center);
  this.map.getView().setZoom(16);

  // Appel API distance
  this.api.getDistance(id1, id2).subscribe({
    next: (res: any) => {
      this.distanceResult = Number(res.distance);
    },
    error: () => {
      console.error("Erreur backend");
      alert("Erreur lors du calcul de distance.");
    }
  });
}


  
  //  OUTILS SPÉCIAUX (buffer, intersection, voisinage)
  

  /** Active l'outil et recharge les données selon le type */
  toggleTool(tool: 'drawing' | 'distance' | 'intersection' | 'voisinage' | 'buffer' | 'filtrage'): void {
  const isSameTool = this.activeTool === tool;

  if (isSameTool) {
    this.activeTool = null;

    // ➤ Outil Drawing
    if (tool === 'drawing') {
      if (this.drawInteraction) {
        this.map.removeInteraction(this.drawInteraction);
        this.drawInteraction = null;
      }
    }

    // ➤ Outil Distance
    if (tool === 'distance') {
      if (this.distanceLineFeature) {
        this.vectorSource.removeFeature(this.distanceLineFeature);
        this.distanceLineFeature = undefined;
      }
      this.selectedId1 = null;
      this.selectedId2 = null;
      this.distanceResult = null;
    }

    // ➤ Outil Intersection
    if (tool === 'intersection') {
      this.intersections = []; // Vider le tableau
      if (this.highlightLayer) {
        this.map.removeLayer(this.highlightLayer);
        this.highlightLayer = undefined;
      }
    }

    // ➤ Outil Voisinage
    if (tool === 'voisinage') {
      this.selectedAnomalieId = null;
      this.anomaliesVoisines = [];
      this.afficherVoisinage = false;
      
    }

    // ➤ Outil Buffer
    if (tool === 'buffer') {
      this.bufferId = 0;
      this.bufferDistance = 0;
      this.removeBufferLayer();
    }

    return;
  }

  // ➤ Activer nouvel outil
  this.activeTool = tool;

  // ➤ Réinitialiser résultats distance si on change d’outil
  if (tool !== 'distance' && this.distanceLineFeature) {
    this.vectorSource.removeFeature(this.distanceLineFeature);
    this.distanceLineFeature = undefined;
    this.distanceResult = null;
  }

  // ➤ Charger intersections (backend)
  if (tool === 'intersection') {
    this.api.getIntersections().subscribe({
      next: data => this.intersections = data,
      error: err => {
        console.error('Erreur API intersections', err);
        alert("Erreur lors du chargement des intersections");
      }
    });
  }

  
}



  /** Charge les anomalies voisines selon un ID et une distance */
  chargerVoisinage(): void {
    if (!this.selectedAnomalieId) return alert('⚠️ Veuillez choisir une anomalie.');
    if (!this.distanceVoisinage || this.distanceVoisinage < 0) return alert('⚠️ Distance invalide.');

    this.api.getVoisinage(this.selectedAnomalieId, this.distanceVoisinage).subscribe({
      next: (data) => {
        this.anomaliesVoisines = data;
        this.afficherVoisinage = true;
      },
      error: () => alert('Erreur lors de la récupération des anomalies voisines.')
    });
  }

  /** Génère une zone tampon (buffer) autour d'une anomalie */
  generateBuffer() {
    if (!this.bufferId || !this.bufferDistance) return alert('ID ou distance manquants.');

    this.api.getBuffer(this.bufferId, this.bufferDistance).subscribe({
      next: (res) => {
        this.activeTool = 'buffer';
        this.removeBufferLayer();

        const features = new GeoJSON().readFeatures(res.buffer, {
          featureProjection: 'EPSG:3857',
        });

        const vectorSource = new VectorSource({ features });
        this.bufferLayer = new VectorLayer({
          source: vectorSource,
          style: new Style({
            stroke: new Stroke({ color: 'blue', width: 2 }),
            fill: new Fill({ color: 'rgba(0, 0, 255, 0.15)' }),
          }),
        });

        this.map.addLayer(this.bufferLayer);
        const extent = vectorSource.getExtent();
        this.map.getView().fit(extent, { padding: [50, 50, 50, 50], maxZoom: 16 });
      },
      error: () => alert('Erreur lors de la génération du buffer.')
    });
  }

  /** Supprime la couche buffer de la carte */
  removeBufferLayer() {
    if (this.bufferLayer) {
      this.map.removeLayer(this.bufferLayer);
      this.bufferLayer = undefined;
    }
  }
 

  
  //  POPUP UI
  

  togglePopup(type: 'form' | 'distance') {
    this.activePopupType = this.activePopupType === type ? null : type;
    this.distanceResult = null;
  }

  closePopup() {
    this.activePopupType = null;
    this.popupVisible = false;
    this.editMode = false;
  }
  highlightIntersection(anomalieId1: number, anomalieId2: number): void {
  // Supprimer ancienne couche de surbrillance
  if (this.highlightLayer) {
    this.map.removeLayer(this.highlightLayer);
    this.highlightLayer = undefined;
  }

  const features: Feature[] = [];

  const f1 = this.vectorSource.getFeatures().find(f => f.get('id') === anomalieId1);
  const f2 = this.vectorSource.getFeatures().find(f => f.get('id') === anomalieId2);

  if (f1) features.push(f1.clone());
  if (f2) features.push(f2.clone());

  if (features.length === 0) return;

  const highlightSource = new VectorSource({ features });

  this.highlightLayer = new VectorLayer({
    source: highlightSource,
    style: new Style({
      stroke: new Stroke({
        color: 'red',
        width: 3,
      }),
      fill: new Fill({
        color: 'rgba(255, 0, 0, 0.2)',
      }),
      image: new CircleStyle({
        radius: 6,
        fill: new Fill({ color: 'red' }),
        stroke: new Stroke({ color: '#fff', width: 2 }),
      }),
    }),
  });

  this.map.addLayer(this.highlightLayer);

  // Zoom automatique
  const extent = highlightSource.getExtent();
  this.map.getView().fit(extent, { padding: [50, 50, 50, 50], maxZoom: 17 });
}
zoomSurAnomalie(anomalieId: Number): void {
  const id = Number(anomalieId); // conversion ici
  const feature = this.vectorSource.getFeatures().find(f => f.get('id') === id);

  if (!feature) {
    alert("Anomalie introuvable sur la carte.");
    return;
  }

  const geometry = feature.getGeometry();
  if (geometry) {
    const extent = geometry.getExtent();
    this.map.getView().fit(extent, {
      padding: [50, 50, 50, 50],
      maxZoom: 19
    });
  }
}
onAnomalieSelectChange(event: Event): void {
  const selectElement = event.target as HTMLSelectElement;
  const value = selectElement.value;
  const id = Number(value);
  if (id) {
    this.zoomSurAnomalie(id);
  }
}


}
  