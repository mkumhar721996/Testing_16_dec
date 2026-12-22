import PDFDocument from 'pdfkit';
import { RecordContent, RecordContentPort } from './record-content.port';

export interface CopyBundle {
  json: {
    profile: Record<string, unknown>;
    medicalHistory: unknown[];
    allergies: unknown[];
    conditions: unknown[];
    documents: { name: string; mimeType: string; contentBase64: string }[];
  };
  pdf: Buffer;
  files: { kind: 'pdf' | 'json'; name: string }[];
}

/** Builds the PDF and the machine-readable copy of a record from a single load, so they cannot differ. */
export class CopyBuilder {
  constructor(private readonly content: RecordContentPort) {}

  async build(patientId: string): Promise<CopyBundle> {
    const record = await this.content.load(patientId);
    const base = fileBase(record.profile.name, patientId);
    return {
      json: {
        profile: record.profile,
        medicalHistory: record.medicalHistory,
        allergies: record.allergies,
        conditions: record.conditions,
        documents: record.documents.map((d) => ({
          name: d.name,
          mimeType: d.mimeType,
          contentBase64: d.bytes.toString('base64'),
        })),
      },
      pdf: await renderPdf(record),
      files: [
        { kind: 'pdf', name: `${base}.pdf` },
        { kind: 'json', name: `${base}.json` },
      ],
    };
  }
}

function fileBase(name: unknown, patientId: string): string {
  const words = typeof name === 'string' ? name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean) : [];
  return `${(words.length ? words.reverse() : [patientId]).join('-')}-record`;
}

function renderPdf(record: RecordContent): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const section = (title: string, lines: string[]) => {
      doc.fontSize(14).text(title, { underline: true }).moveDown(0.3);
      doc.fontSize(10);
      if (lines.length === 0) doc.text('None recorded.');
      for (const line of lines) doc.text(line);
      doc.moveDown();
    };
    const entries = (items: unknown[]) => items.map((i) => `- ${JSON.stringify(i)}`);

    doc.fontSize(18).text('Copy of your record').moveDown();
    section(
      'Profile',
      Object.entries(record.profile).map(([key, value]) => `${key}: ${String(value ?? '')}`),
    );
    section('Medical history', entries(record.medicalHistory));
    section('Allergies', entries(record.allergies));
    section('Conditions', entries(record.conditions));
    section(
      'Documents',
      record.documents.map((d) => `- ${d.name} (${d.mimeType})`),
    );
    doc.end();
  });
}
