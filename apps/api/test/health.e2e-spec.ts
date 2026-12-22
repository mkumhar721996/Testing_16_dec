import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TokenVerifier } from '../src/auth/token-verifier';
import { InMemoryPatientRepository } from '../src/patients/in-memory-patient.repository';
import { PatientRepository } from '../src/patients/patient.repository';
import { FakeTokenVerifier } from './support/fake-token-verifier';

describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PatientRepository)
      .useValue(new InMemoryPatientRepository())
      .overrideProvider(TokenVerifier)
      .useValue(new FakeTokenVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });
});
