import { seededRecord } from '../testing/fixtures';
import { CopyBuilder } from './copy-builder';
import { InMemoryRecordContent } from './in-memory-record-content';

describe('CopyBuilder', () => {
  let content: InMemoryRecordContent;
  let load: jest.SpyInstance;
  let builder: CopyBuilder;

  beforeEach(() => {
    content = new InMemoryRecordContent();
    content.seed('p1', seededRecord());
    load = jest.spyOn(content, 'load');
    builder = new CopyBuilder(content);
  });

  it('contains all record content (AC7)', async () => {
    const bundle = await builder.build('p1');
    expect(Object.keys(bundle.json)).toEqual(
      expect.arrayContaining(['profile', 'medicalHistory', 'allergies', 'conditions', 'documents']),
    );
    expect(bundle.json.medicalHistory).toHaveLength(2);
    expect(bundle.json.allergies).toHaveLength(1);
    expect(bundle.json.conditions).toHaveLength(2);
    expect(bundle.json.documents).toHaveLength(4);
    expect(bundle.json.documents[0].contentBase64).toBe(Buffer.from('document 1').toString('base64'));
  });

  it('provides a PDF (AC8)', async () => {
    const bundle = await builder.build('p1');
    expect(bundle.pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(bundle.files).toEqual([
      { kind: 'pdf', name: 'delaney-marcus-record.pdf' },
      { kind: 'json', name: 'delaney-marcus-record.json' },
    ]);
  });

  it('builds the PDF and the JSON from one load (AC9)', async () => {
    await builder.build('p1');
    expect(load).toHaveBeenCalledTimes(1);
  });
});
