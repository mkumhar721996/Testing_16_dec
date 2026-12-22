import { randomBytes } from 'node:crypto';
import { DocumentCrypto } from './document-crypto';

describe('DocumentCrypto', () => {
  const key = randomBytes(32);

  it('stores bytes that are not the plaintext and decrypts them back', () => {
    const crypto = new DocumentCrypto(key);
    const plain = Buffer.from('patient scan content');
    const stored = crypto.encrypt(plain);
    expect(stored.equals(plain)).toBe(false);
    expect(crypto.decrypt(stored).equals(plain)).toBe(true);
  });

  it('uses a fresh IV for each encryption', () => {
    const crypto = new DocumentCrypto(key);
    const plain = Buffer.from('same');
    expect(crypto.encrypt(plain).equals(crypto.encrypt(plain))).toBe(false);
  });

  it('refuses tampered data', () => {
    const crypto = new DocumentCrypto(key);
    const stored = crypto.encrypt(Buffer.from('abc'));
    stored[stored.length - 1] ^= 1;
    expect(() => crypto.decrypt(stored)).toThrow();
  });

  it('refuses a key of the wrong length', () => {
    expect(() => new DocumentCrypto(randomBytes(16))).toThrow(/32 bytes/);
  });

  it('refuses to start without DOCUMENTS_ENCRYPTION_KEY', () => {
    expect(() => DocumentCrypto.fromEnv({})).toThrow(/DOCUMENTS_ENCRYPTION_KEY/);
    expect(() => DocumentCrypto.fromEnv({ DOCUMENTS_ENCRYPTION_KEY: randomBytes(32).toString('base64') })).not.toThrow();
  });
});
