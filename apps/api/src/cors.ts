import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

/**
 * Explicit allow-list, never `*`: the responses are health data (ADR-0014).
 * `CORS_ORIGINS` is a comma-separated list of web origins (default: the Vite dev origin).
 */
export function corsOptions(): CorsOptions {
  return {
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(','),
    methods: ['GET', 'PUT'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  };
}
