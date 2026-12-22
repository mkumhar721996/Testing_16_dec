import { PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const RETENTION_YEARS = 3;

export type DocumentExt = 'PDF' | 'JPG' | 'PNG';
export type DocumentKind = 'Scan' | 'Lab report' | 'Image';
export const DOCUMENT_KINDS: readonly DocumentKind[] = ['Scan', 'Lab report', 'Image'];

export interface UploadedFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const NOTHING_ADDED = 'Nothing was added to the record.';

export const TOO_LARGE_MESSAGE = `The limit is 10 MB. Compress the file or split it, then upload again. ${NOTHING_ADDED}`;

const TYPES: Record<DocumentExt, { exts: string[]; mimes: string[]; magic: number[] }> = {
  PDF: { exts: ['pdf'], mimes: ['application/pdf'], magic: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  JPG: { exts: ['jpg', 'jpeg'], mimes: ['image/jpeg'], magic: [0xff, 0xd8, 0xff] },
  PNG: { exts: ['png'], mimes: ['image/png'], magic: [0x89, 0x50, 0x4e, 0x47] },
};

function megabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function validateUpload(file: UploadedFile): { ext: DocumentExt } {
  const fileExt = file.originalname.includes('.') ? file.originalname.split('.').pop()!.toLowerCase() : '';
  const match = (Object.keys(TYPES) as DocumentExt[]).find((ext) => TYPES[ext].exts.includes(fileExt));
  const type = match && TYPES[match];
  const valid =
    type !== undefined &&
    type.mimes.includes(file.mimetype) &&
    type.magic.every((byte, i) => file.buffer[i] === byte);
  if (!match || !valid) {
    const label = fileExt ? `a ${fileExt.toUpperCase()} file` : 'not a supported file';
    throw new UnsupportedMediaTypeException(
      `${file.originalname} is ${label}. Upload a PDF, JPG or PNG instead. ${NOTHING_ADDED}`,
    );
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new PayloadTooLargeException(`${file.originalname} is ${megabytes(file.size)}. ${TOO_LARGE_MESSAGE}`);
  }
  return { ext: match };
}

export function addYears(date: Date, years: number): Date {
  const result = new Date(date);
  result.setUTCFullYear(result.getUTCFullYear() + years);
  return result;
}

export function isRetained(addedAt: Date, now: Date): boolean {
  return addYears(addedAt, RETENTION_YEARS) > now;
}

export function retentionCutoff(now: Date): Date {
  return addYears(now, -RETENTION_YEARS);
}
