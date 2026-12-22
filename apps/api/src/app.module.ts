import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ClinicalBackgroundModule } from './clinical-background/clinical-background.module';
import { DatabaseModule } from './db/database.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [DatabaseModule, AuthModule, HealthModule, ClinicalBackgroundModule],
})
export class AppModule {}
