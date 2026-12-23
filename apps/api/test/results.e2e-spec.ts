import { CanActivate, ExecutionContext, INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PatientAuthGuard } from '../src/auth/patient-auth.guard';
import { InMemoryResultsRepository } from '../src/results/in-memory-results.repository';
import { RESULTS_REPOSITORY } from '../src/results/results.repository';
import { LabResult } from '../src/results/results.types';

const make = (over: Partial<LabResult>): LabResult => ({
  id: 'x',
  patientId: 'patient-1',
  name: 'Full blood count',
  type: 'lab',
  takenOn: '2026-12-18',
  value: 'Haemoglobin 128 g/L',
  flag: 'in_range',
  reviewedBy: 'Dr. Priya Nair',
  reviewedAt: '2026-12-19',
  comment: null,
  ...over,
});

// Test stand-in for the Identity epic's token validation: "Bearer <patient id>".
class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException();
    req.auth = { sub: header.slice('Bearer '.length) };
    return true;
  }
}

describe('Results (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const repo = new InMemoryResultsRepository();
    repo.seed([
      make({ id: 'r-reviewed' }),
      make({ id: 'r-pending', reviewedAt: null, reviewedBy: null }),
      make({ id: 'r-other', patientId: 'patient-2' }),
    ]);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RESULTS_REPOSITORY)
      .useValue(repo)
      .overrideGuard(PatientAuthGuard)
      .useClass(TestAuthGuard)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns only the signed-in patient\'s reviewed results', async () => {
    const res = await request(app.getHttpServer())
      .get('/results/mine')
      .set('Authorization', 'Bearer patient-1')
      .expect(200);
    expect(res.body.map((r: { id: string }) => r.id)).toEqual(['r-reviewed']);
    expect(res.body[0]).not.toHaveProperty('patientId');
  });

  it('refuses an anonymous caller', async () => {
    await request(app.getHttpServer()).get('/results/mine').expect(401);
  });
});

describe('Results (e2e) with the real guard', () => {
  it('answers 401 while nothing validates tokens', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();
    await request(app.getHttpServer()).get('/results/mine').set('Authorization', 'Bearer patient-1').expect(401);
    await app.close();
  });
});
