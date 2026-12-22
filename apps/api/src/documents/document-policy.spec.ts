import { PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import { MAX_DOCUMENT_BYTES, isRetained, retentionCutoff, validateUpload } from './document-policy';

const PDF = Buffer.from('%PDF-1.7 test');
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);

const file = (originalname: string, mimetype: string, buffer: Buffer, size = buffer.length) => ({
  originalname,
  mimetype,
  size,
  buffer,
});

describe('document-policy', () => {
  describe('validateUpload', () => {
    it('accepts a PDF, JPG and PNG', () => {
      expect(validateUpload(file('a.pdf', 'application/pdf', PDF)).ext).toBe('PDF');
      expect(validateUpload(file('a.jpg', 'image/jpeg', JPG)).ext).toBe('JPG');
      expect(validateUpload(file('a.jpeg', 'image/jpeg', JPG)).ext).toBe('JPG');
      expect(validateUpload(file('a.PNG', 'image/png', PNG)).ext).toBe('PNG');
    });

    it('accepts a file of exactly 10 MB', () => {
      expect(validateUpload(file('a.pdf', 'application/pdf', PDF, MAX_DOCUMENT_BYTES)).ext).toBe('PDF');
    });

    it('rejects a file over 10 MB with the limit in the message', () => {
      const f = file('spine-mri-full.pdf', 'application/pdf', PDF, MAX_DOCUMENT_BYTES + 1);
      expect(() => validateUpload(f)).toThrow(PayloadTooLargeException);
      expect(() => validateUpload(f)).toThrow(/The limit is 10 MB\./);
    });

    it('rejects a TIFF with a visible message', () => {
      const f = file('allergy-scan.tiff', 'image/tiff', Buffer.from('II*\0'));
      expect(() => validateUpload(f)).toThrow(UnsupportedMediaTypeException);
      expect(() => validateUpload(f)).toThrow(
        /Upload a PDF, JPG or PNG instead\. Nothing was added to the record\./,
      );
    });

    it('rejects a .pdf whose bytes are not a PDF', () => {
      expect(() => validateUpload(file('a.pdf', 'application/pdf', Buffer.from('MZ....')))).toThrow(
        UnsupportedMediaTypeException,
      );
    });

    it('rejects an .exe renamed to .png', () => {
      expect(() => validateUpload(file('a.png', 'image/png', Buffer.from('MZ....')))).toThrow(
        UnsupportedMediaTypeException,
      );
    });

    it('rejects a declared MIME type that does not match the extension', () => {
      expect(() => validateUpload(file('a.pdf', 'image/png', PDF))).toThrow(UnsupportedMediaTypeException);
    });
  });

  describe('retention', () => {
    const now = new Date('2026-12-22T00:00:00Z');

    it('keeps a document added less than 3 years ago', () => {
      expect(isRetained(new Date('2026-11-18'), now)).toBe(true);
      expect(isRetained(new Date('2023-12-23'), now)).toBe(true);
    });

    it('expires a document at exactly 3 years and after', () => {
      expect(isRetained(new Date('2023-12-22'), now)).toBe(false);
      expect(isRetained(new Date('2023-10-30'), now)).toBe(false);
    });

    it('computes the cutoff 3 years back', () => {
      expect(retentionCutoff(now).toISOString()).toBe('2023-12-22T00:00:00.000Z');
    });
  });
});
