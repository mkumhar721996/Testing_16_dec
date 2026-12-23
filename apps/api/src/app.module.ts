import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './db/database.module';
import { HealthModule } from './health/health.module';
import { MedicationsModule } from './medications/medications.module';

@Module({
  imports: [DatabaseModule, AuthModule, HealthModule, MedicationsModule],
})
export class AppModule {}
