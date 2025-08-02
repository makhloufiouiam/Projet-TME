import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Anomalie } from '../anomalies/anomalie/anomalie';
import { AnomalieService } from './anomalie.service';
import { AnomalieController } from './anomalie.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Anomalie])],
  providers: [AnomalieService],
  controllers: [AnomalieController],
})
export class AnomalieModule {}

