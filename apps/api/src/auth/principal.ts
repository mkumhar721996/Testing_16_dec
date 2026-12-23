import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface Principal {
  subject: string;
  roles: string[];
}

export const CurrentPrincipal = createParamDecorator((_data: unknown, context: ExecutionContext): Principal => {
  return context.switchToHttp().getRequest<{ principal: Principal }>().principal;
});
