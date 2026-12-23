import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { ResultsModule } from './results/results.module';

@Module({
  imports: [HealthModule, ResultsModule],
})
export class AppModule {}
