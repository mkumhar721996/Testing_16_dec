import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { ReadingsModule } from './readings/readings.module';

@Module({
  imports: [HealthModule, ReadingsModule],
})
export class AppModule {}
