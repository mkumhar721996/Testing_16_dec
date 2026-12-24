import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';

/**
 * The patient id is the verified Auth0 subject the Common API auth guard puts on the
 * request (`request.auth.sub`). Never read from the body or the query.
 */
export const CurrentPatientId = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const sub: unknown = ctx.switchToHttp().getRequest().auth?.sub;
  if (typeof sub !== 'string' || sub === '') throw new UnauthorizedException();
  return sub;
});
