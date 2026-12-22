import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TOKEN_VERIFIER } from '../auth/token-verifier';
import { bearer, FakeTokenVerifier } from '../testing/fixtures';
import { PrivacyRequestsModule } from './privacy-requests.module';
import { RECORD_CONTENT, RecordContentPort } from './record-content.port';

describe('RecordDataController', () => {
  let app: INestApplication;
  let content: jest.Mocked<RecordContentPort>;

  beforeEach(async () => {
    content = {
      load: jest.fn(),
      displayName: jest.fn(),
      erasePersonalData: jest.fn(),
      isPersonalDataShown: jest.fn(),
    };
    const moduleRef = await Test.createTestingModule({ imports: [PrivacyRequestsModule] })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(new FakeTokenVerifier())
      .overrideProvider(RECORD_CONTENT)
      .useValue(content)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it.each([
    ['clinician', bearer('clinician', 'c1')],
    ['patient', bearer('patient', 'u1', 'p1')],
  ])('refuses export by a %s before loading the record (AC3)', async (_role, token) => {
    await request(app.getHttpServer())
      .get('/patients/p1/record/export')
      .set('Authorization', token)
      .expect(403);
    expect(content.load).not.toHaveBeenCalled();
  });

  it.each([
    ['clinician', bearer('clinician', 'c1')],
    ['patient', bearer('patient', 'u1', 'p1')],
  ])('refuses deletion by a %s without changing the record (AC4)', async (_role, token) => {
    await request(app.getHttpServer())
      .delete('/patients/p1/record')
      .set('Authorization', token)
      .expect(403);
    expect(content.erasePersonalData).not.toHaveBeenCalled();
  });

  it('refuses a request without a token with 401', async () => {
    await request(app.getHttpServer()).get('/patients/p1/record/export').expect(401);
  });

  it('needs an open request of the matching type for an admin (409)', async () => {
    const admin = bearer('admin', 'a1');
    await request(app.getHttpServer())
      .get('/patients/p1/record/export')
      .set('Authorization', admin)
      .expect(409);
    await request(app.getHttpServer())
      .delete('/patients/p1/record')
      .set('Authorization', admin)
      .expect(409);
    expect(content.load).not.toHaveBeenCalled();
    expect(content.erasePersonalData).not.toHaveBeenCalled();
  });
});
