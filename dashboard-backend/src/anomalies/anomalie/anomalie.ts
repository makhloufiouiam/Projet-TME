import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

import { Geometry } from 'geojson';

@Entity()
export class Anomalie {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  titre: string;

  @Column()
  description: string;

  

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  date: Date;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Geometry', // 'Point' | 'LineString' | 'Polygon' si tu veux restreindre
    srid: 4326,
    nullable: true
  })
  geom: Geometry;
}



