import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** The signed-in patient's id, taken from the validated token only. */
export const CurrentPatient = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => context.switchToHttp().getRequest().auth.sub,
);
