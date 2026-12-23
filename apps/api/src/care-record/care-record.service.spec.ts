import { ForbiddenException } from '@nestjs/common';
import { CareRecordService } from './care-record.service';
import { InMemoryCareRecordRepository } from './in-memory-care-record.repository';

describe('CareRecordService', () => {
  const now = new Date('2026-12-23T10:00:00Z');
  const yearsAgo = (n: number) => new Date(Date.UTC(now.getUTCFullYear() - n, 11, 23, 10));
  let repo: InMemoryCareRecordRepository;
  let service: CareRecordService;
  let p1: string;
  let p2: string;
  const patient1 = { id: 'sub-1', role: 'patient' as const };

  beforeEach(() => {
    repo = new InMemoryCareRecordRepository();
    p1 = repo.addPatient({ name: 'One', mrn: '1', dateOfBirth: '1988-03-14', authSubject: 'sub-1' }).id;
    p2 = repo.addPatient({ name: 'Two', mrn: '2', dateOfBirth: '1990-01-01', authSubject: 'sub-2' }).id;
    service = new CareRecordService(repo);
  });

  it('AC7: shows a note saved 29 years ago (no age filter)', async () => {
    repo.seedNote({ patientId: p1, authorId: 'dr-a', authorName: 'Dr. A', text: 'Tonsillitis review', createdAt: yearsAgo(29) });
    const { notes } = await service.getCareRecord(patient1, p1);
    expect(notes.map((n) => n.text)).toContain('Tonsillitis review');
  });

  it('AC6: a patient is refused another patient record and sees none of its notes', async () => {
    repo.seedNote({ patientId: p2, authorId: 'dr-a', authorName: 'Dr. A', text: 'Other text', createdAt: yearsAgo(1) });
    await expect(service.getCareRecord(patient1, p2)).rejects.toBeInstanceOf(ForbiddenException);
    const own = await service.getCareRecord(patient1, p1);
    expect(JSON.stringify(own)).not.toContain('Other text');
  });
});
