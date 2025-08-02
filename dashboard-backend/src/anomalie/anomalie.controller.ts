import { Controller, Get, Post, Body, Param, Delete,Query ,Put} from '@nestjs/common';
import { AnomalieService } from './anomalie.service';
import { Anomalie } from '../anomalies/anomalie/anomalie';

@Controller('anomalies')
export class AnomalieController {
  constructor(private readonly anomalieService: AnomalieService) {}

  @Get()
  findAll(): Promise<any[]> {
    return this.anomalieService.findAll();
  }

  @Post()
  create(@Body() anomalie: any): Promise<void> {
    return this.anomalieService.create(anomalie);
  }


  @Delete(':id')
  delete(@Param('id') id: number): Promise<void> {
    return this.anomalieService.remove(id);
  }
  @Put()
  async update(
    @Query('id') id: string, // ⚠️ Attention : les query params sont des strings
    @Body() updateData: any,
  ): Promise<void> {
    return this.anomalieService.update(Number(id), updateData);
  }
  @Get('verifier')
  async verifierRelation(
    @Query('pointId') pointId: number,
    @Query('polygoneId') polygoneId: number,
  ) {
    const estDans = await this.anomalieService.verifierSiPointEstDansPolygone(pointId, polygoneId);
    
    return { estDans };
  }
  @Get('intersecte')
  async isIntersecting(
    @Query('id1') id1: number,
    @Query('id2') id2: number,
  ): Promise<{ intersecte: boolean }> {
    const intersecte = await this.anomalieService.checkIntersection(id1, id2);
    return { intersecte };
  }

  @Get('distance-entre')
  async getDistanceEntreAnomalies(
    @Query('id1') id1: number,
    @Query('id2') id2: number,
  ) {
    const distance = await this.anomalieService.calculerDistance(id1, id2);
    return { distance }; 
  }
  @Get('aire-triangle')
  async getAireTriangle(
    @Query('id1') id1: number,
    @Query('id2') id2: number,
    @Query('id3') id3: number,
  ) {
    const area = await this.anomalieService.calculerAireTriangle(id1, id2, id3);
    return { area }; 
  }
  @Get('longueur')
  async getLongueur(@Query('id') id: number) {
    const longueur = await this.anomalieService.getLongueur(id);
    return {longueur};
  }
  @Get('perimetre')
  async getPerimetre(@Query('id') id: number) {
    const perimetre = await this.anomalieService.getPerimetre(id);
    return {perimetre};
  }
  @Get('aire')
  async calculerAire(@Query('id') id: number) {
    const aire = await this.anomalieService.getAire(id);
    return { aire };
  }
  @Get('intersections')
  async getIntersections() {
    return this.anomalieService.getAnomaliesQuiSIntersectent();
  }
  @Get('proche')
  async voisinage(@Query('id') id:number , @Query('distance' )distance: number){
    return this.anomalieService.findAnomaliesProchesPolygone(id, distance)
  }
  @Get('buffer')
  async genererBuffer(
    @Query('id') id: number,
    @Query('distance') distance: number
  ) {
    const buffer = await this.anomalieService.genererBuffer(id, distance);
    return { buffer };
  }
  

}

