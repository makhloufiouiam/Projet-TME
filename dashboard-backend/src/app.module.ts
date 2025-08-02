import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataController } from './data/data.controller';
import { Anomalie } from './anomalies/anomalie/anomalie';
import { AnomalieModule } from './anomalie/anomalie.module';


@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'admin123',
      database: 'dashboard_db', 
      synchronize: true,
      autoLoadEntities: true,
    }),
    TypeOrmModule.forFeature([Anomalie]),
    AnomalieModule, 
  ],
  controllers: [DataController],
})
export class AppModule {}


