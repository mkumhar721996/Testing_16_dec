import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { generateKeyPair, KeyLike, SignJWT } from 'jose';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AUTH_KEY_RESOLVER, AUTH_SETTINGS, AuthSettings } from '../src/auth/auth.config';
import { Auth0ManagementClient } from '../src/mfa/auth0-management.client';

const ROLES_CLAIM = 'https://clinic-care.example/roles';
const settings: AuthSettings = {
  domain: 'tenant.example.auth0.com',
  audience: 'https://api.clinic-care.example',
  rolesClaim: ROLES_CLAIM,
};

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let privateKey: KeyLike;

  const sign = (opts: { audience?: string; expiresIn?: string } = {}) =>
    new SignJWT({ [ROLES_CLAIM]: ['patient'] })
      .setProtectedHeader({ alg: 'RS256' })
      .setSubject('auth0|patient1')
      .setIssuer(`https://${settings.domain}/`)
      .setAudience(opts.audience ?? settings.audience!)
      .setIssuedAt()
      .setExpirationTime(opts.expiresIn ?? '5m')
      .sign(privateKey);

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    privateKey = pair.privateKey;
    const management: Partial<Auth0ManagementClient> = {
      getAppMetadata: async () => ({ patient_mfa_enabled: true }),
    };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AUTH_SETTINGS)
      .useValue(() => settings)
      .overrideProvider(AUTH_KEY_RESOLVER)
      .useValue(async () => pair.publicKey)
      .overrideProvider(Auth0ManagementClient)
      .useValue(management)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('refuses a request with no token', () => {
    return request(app.getHttpServer()).get('/me/mfa').expect(401);
  });

  it('refuses a malformed token', () => {
    return request(app.getHttpServer()).get('/me/mfa').set('Authorization', 'Bearer nope').expect(401);
  });

  it('refuses an expired token', async () => {
    const token = await sign({ expiresIn: '-1m' });
    await request(app.getHttpServer()).get('/me/mfa').set('Authorization', `Bearer ${token}`).expect(401);
  });

  it('refuses a token for the wrong audience', async () => {
    const token = await sign({ audience: 'https://other.example' });
    await request(app.getHttpServer()).get('/me/mfa').set('Authorization', `Bearer ${token}`).expect(401);
  });

  it('keeps /health public', () => {
    return request(app.getHttpServer()).get('/health').expect(200);
  });

  it('lets a valid patient token reach /me/mfa', async () => {
    const token = await sign();
    await request(app.getHttpServer())
      .get('/me/mfa')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect({ enabled: true });
  });
});
