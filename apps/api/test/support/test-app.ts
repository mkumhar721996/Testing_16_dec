import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { TokenVerifier } from '../../src/auth/token-verifier';
import { InMemoryPatientRepository } from '../../src/patients/in-memory-patient.repository';
import { PatientRepository } from '../../src/patients/patient.repository';
import { Patient } from '../../src/patients/patient.types';
import { FakeTokenVerifier } from './fake-token-verifier';

export const auth = (token: string): { Authorization: string } => ({
  Authorization: `Bearer ${token}`,
});

export interface TestApp {
  app: INestApplication;
  repo: PatientRepository;
  priya: Patient;
  daniel: Patient;
  marcus: Patient;
}

export async function createTestApp(): Promise<TestApp> {
  const repo = new InMemoryPatientRepository();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PatientRepository)
    .useValue(repo)
    .overrideProvider(TokenVerifier)
    .useValue(new FakeTokenVerifier())
    .compile();
  const app = moduleRef.createNestApplication();
  await app.init();

  const base = { sex: 'Female', language: 'English', address: '', emergencyContact: '' };
  const priya = await repo.insert({
    ...base,
    auth0Sub: 'auth0|priya',
    firstName: 'Priya',
    lastName: 'Raman',
    dateOfBirth: '1986-03-14',
    phone: '07700 900123',
    email: 'priya.raman@example.com',
    reviewFlag: false,
  });
  const daniel = await repo.insert({
    ...base,
    sex: 'Male',
    auth0Sub: 'auth0|daniel',
    firstName: 'Daniel',
    lastName: 'Whitfield',
    dateOfBirth: '1990-01-05',
    phone: '07700 900777',
    email: 'daniel@example.com',
    reviewFlag: false,
  });
  const marcus = await repo.insert({
    ...base,
    sex: 'Male',
    auth0Sub: null,
    firstName: 'Marcus',
    lastName: 'Delaney',
    dateOfBirth: '1971-11-02',
    phone: '07700 900456',
    email: 'm.delaney@example.com',
    reviewFlag: false,
  });
  return { app, repo, priya, daniel, marcus };
}
