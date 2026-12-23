import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './app.module';

describe('AppModule startup', () => {
  let app: INestApplication;
  const saved = { ...process.env };

  beforeAll(async () => {
    delete process.env.DATABASE_URL;
    delete process.env.AUTH0_ISSUER_URL;
    delete process.env.AUTH0_AUDIENCE;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    process.env = saved;
  });

  it('serves /health without a token', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('refuses availability without a token', () => {
    return request(app.getHttpServer()).get('/clinicians/c1/availability').expect(401);
  });
});
