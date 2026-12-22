import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { PatientsModule } from './patients/patients.module';

@Module({
  imports: [AuthModule, HealthModule, PatientsModule],
})
export class AppModule {}
