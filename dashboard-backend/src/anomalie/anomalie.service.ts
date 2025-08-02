import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Anomalie } from '../anomalies/anomalie/anomalie';
import { DataSource } from 'typeorm';


@Injectable()
export class AnomalieService {
  constructor(
    @InjectRepository(Anomalie)
    private anomalieRepo: Repository<Anomalie>,
    private dataSource: DataSource
  ) {}

  //  Récupérer toutes les anomalies avec géométrie GeoJSON
  async findAll(): Promise<any[]> {
    return this.anomalieRepo
      .createQueryBuilder('anomalie')
      .select([
        'anomalie.id AS id',
        'anomalie.titre AS titre',
        'anomalie.description AS description',
        'anomalie.date AS date',
        "ST_AsGeoJSON(anomalie.geom) AS geometry"
      ])
      .getRawMany();
  }

  async create(data: any): Promise<void> {
  await this.anomalieRepo
    .createQueryBuilder()
    .insert()
    .into(Anomalie)
    .values({
      titre: data.titre,
      description: data.description,
      date: new Date(data.date),
      geom: () => `ST_SetSRID(ST_GeomFromGeoJSON('${JSON.stringify(data.geometry)}'), 4326)`
    })
    .execute();
  }



  // Supprimer une anomalie
  async remove(id: number): Promise<void> {
    await this.anomalieRepo.delete(id);
  }
  async update(id: number, updateData: any): Promise<void> {
    const anomalie = await this.anomalieRepo.findOneBy({ id });
    if (!anomalie) {
      throw new Error('Anomalie non trouvée');
    }

    anomalie.titre = updateData.titre ?? anomalie.titre;
    anomalie.description = updateData.description ?? anomalie.description;

    await this.anomalieRepo.save(anomalie);
  }



  async verifierSiPointEstDansPolygone(pointId: number, polygoneId: number): Promise<boolean> {
    const result = await this.dataSource.query(
      `
      SELECT ST_Contains(poly.geom, pt.geom) AS est_dans
      FROM anomalie pt, anomalie poly
      WHERE pt.id = $1 AND poly.id = $2
      `,
      [pointId, polygoneId]
    );

    const estDans = result[0]?.est_dans ?? false;
    console.log(`Le point ${pointId} ${estDans ? "est" : "n'est pas"} dans le polygone ${polygoneId}`);
    return estDans;
  }
  async calculerDistance(id1: number, id2: number): Promise<number> {
    const result = await this.dataSource.query(
    `
    SELECT ST_Distance(
      a1.geom::geography,
      a2.geom::geography
    ) AS distance
    FROM anomalie a1, anomalie a2
    WHERE a1.id = $1 AND a2.id = $2
    `,
    [id1, id2]
  );

  const distance = result[0]?.distance;
  console.log(`Distance entre l’anomalie ${id1} et ${id2} : ${distance} mètres`);
  return distance;
}
async calculerAireTriangle(id1: number, id2: number, id3: number): Promise<number> {
  const result = await this.dataSource.query(
    `
    SELECT ST_Area(
      ST_MakePolygon(
        ST_MakeLine(ARRAY[
          a1.geom,
          a2.geom,
          a3.geom,
          a1.geom  -- fermer le polygone
        ])::geometry
      )::geography
    ) AS area
    FROM anomalie a1, anomalie a2, anomalie a3
    WHERE a1.id = $1 AND a2.id = $2 AND a3.id = $3
    `,
    [id1, id2, id3]
  );

  const area = result[0]?.area;
  console.log(`Aire du triangle (${id1}, ${id2}, ${id3}) : ${area} m²`);
  return area;
}
 async checkIntersection(id1: number, id2: number): Promise<boolean> {
    const result = await this.dataSource.query(
      `
      
      `,
      [id1, id2]
    );
    
    
    const intersecte = result[0]?.intersecte ?? false;
    console.log(`Les objets ${id1} et ${id2} ${intersecte ? "s'intersectent" : "ne s'intersectent pas"}`);
    return intersecte;
  }
  async getLongueur(id: number): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT ST_Length(ST_Transform(geom, 3857)) AS longueur FROM anomalie WHERE id = $1`,
       [id]
    );
   return result[0]?.longueur ?? 0;
  }
  async getPerimetre(id: number): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT ST_Perimeter(ST_Transform(geom,3857)) As perimetre FROM anomalie WHERE id = $1`,
       [id]
    );
    return result[0]?.perimetre ?? 0;
  }
  async getAire(id: number): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT ST_Area(ST_Transform(geom, 3857)) AS aire FROM anomalie WHERE id = $1`,
      [id]
    );
    return result[0]?.aire ?? 0;
  }
  async getAnomaliesQuiSIntersectent(): Promise<any[]> {
  const result = await this.dataSource.query(
    `SELECT 
       a1.id AS id1,
       a1.titre AS titre1,
       a2.id AS id2,
       a2.titre AS titre2
     FROM anomalie a1
     JOIN anomalie a2 ON a1.id < a2.id
     WHERE ST_Intersects(a1.geom, a2.geom)`
  );

  console.log("Anomalies qui s'intersectent :");
  result.forEach(r => {
    console.log(` - Anomalie ${r.id1} (${r.titre1}) intersecte avec ${r.id2} (${r.titre2})`);
  });

  return result;
}
async findAnomaliesProchesPolygone(polygoneId: number, distance: number): Promise<any[]> {
  const query = `
    SELECT a.id AS id_point, a.titre, a.description,
       ST_Distance(
         ST_Transform(a.geom, 3857),
         ST_Transform(b.geom, 3857)
       ) AS distance
       FROM anomalie a
       JOIN anomalie b ON a.id != b.id
       WHERE ST_DWithin(
                ST_Transform(a.geom, 3857),
                ST_Transform(b.geom, 3857),
                $1
             )
         
         AND b.id = $2
       ORDER BY distance ASC;
         `;

  try {
    return await this.dataSource.query(query, [distance, polygoneId]);
  } catch (error) {
    console.error('❌ ERREUR SQL:', error); // Console log pour déboguer
    throw error;
  }
}
async genererBuffer(id: number, distance: number): Promise<any> {
  const query = `
    SELECT ST_AsGeoJSON(ST_Buffer(geom::geography, $2)::geometry) as buffer
    FROM anomalie
    WHERE id = $1
  `;

  const result = await this.dataSource.query(query, [id, distance]);
  return JSON.parse(result[0].buffer);
}

  
}


