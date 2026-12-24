import { Body, Controller, Get, Param, Post, Req, UnauthorizedException } from '@nestjs/common';
import { ConnectionService } from './connection.service';
import { HistoryService } from './history.service';
import { ImportService } from './import.service';

type AuthenticatedRequest = { user?: { id?: string } };

/** The patient id comes from the authenticated user the Auth0 guard sets on the request, never the body. */
const patientIdOf = (req: AuthenticatedRequest): string => {
  const id = req.user?.id;
  if (!id) throw new UnauthorizedException();
  return id;
};

@Controller()
export class DeviceImportsController {
  constructor(
    private readonly connections: ConnectionService,
    private readonly imports: ImportService,
    private readonly history: HistoryService,
  ) {}

  @Post('device-connections')
  connect(@Req() req: AuthenticatedRequest, @Body() body: { provider: string; grant: string }) {
    return this.connections.connect(patientIdOf(req), { provider: body?.provider, grant: body?.grant });
  }

  @Get('device-connections')
  listConnections(@Req() req: AuthenticatedRequest) {
    return this.connections.listConnections(patientIdOf(req));
  }

  @Post('device-connections/:id/readings')
  importReading(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: object) {
    return this.imports.importReading(patientIdOf(req), id, body ?? {});
  }

  @Get('imported-readings')
  listImported(@Req() req: AuthenticatedRequest) {
    return this.history.listImported(patientIdOf(req));
  }
}
