import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

/** AES-256-GCM. Stored layout: iv (12) | auth tag (16) | ciphertext. */
export class DocumentCrypto {
  constructor(private readonly key: Buffer) {
    if (key.length !== KEY_BYTES) {
      throw new Error(`DOCUMENTS_ENCRYPTION_KEY must decode to ${KEY_BYTES} bytes`);
    }
  }

  static fromEnv(env: NodeJS.ProcessEnv): DocumentCrypto {
    const raw = env.DOCUMENTS_ENCRYPTION_KEY;
    if (!raw) {
      throw new Error('DOCUMENTS_ENCRYPTION_KEY is not set');
    }
    return new DocumentCrypto(Buffer.from(raw, 'base64'));
  }

  encrypt(plain: Buffer): Buffer {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const body = Buffer.concat([cipher.update(plain), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]);
  }

  decrypt(stored: Buffer): Buffer {
    const iv = stored.subarray(0, IV_BYTES);
    const tag = stored.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
    const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(stored.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
  }
}
