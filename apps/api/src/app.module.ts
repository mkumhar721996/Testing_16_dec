import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { TargetRangesModule } from './target-ranges/target-ranges.module';

@Module({
  imports: [HealthModule, TargetRangesModule],
})
export class AppModule {}
