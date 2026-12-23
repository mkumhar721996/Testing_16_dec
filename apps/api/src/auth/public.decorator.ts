import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Opts a route out of the global JwtAuthGuard. Use only for liveness checks. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
