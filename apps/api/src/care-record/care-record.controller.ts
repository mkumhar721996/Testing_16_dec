import { Body, Controller, Get, HttpCode, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { Principal } from '../auth/principal';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CareRecordService } from './care-record.service';

const principalOf = (request: AuthedRequest): Principal => request.principal as Principal;

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class CareRecordController {
  constructor(private readonly service: CareRecordService) {}

  @Get('patients/:patientId')
  @Roles('doctor', 'admin', 'patient')
  patient(@Req() request: AuthedRequest, @Param('patientId') patientId: string) {
    return this.service.getPatient(principalOf(request), patientId);
  }

  @Get('patients/:patientId/care-record')
  @Roles('doctor', 'patient')
  careRecord(@Req() request: AuthedRequest, @Param('patientId') patientId: string) {
    return this.service.getCareRecord(principalOf(request), patientId);
  }

  @Post('patients/:patientId/visit-notes')
  @Roles('doctor')
  create(@Req() request: AuthedRequest, @Param('patientId') patientId: string, @Body() body: unknown) {
    return this.service.createNote(principalOf(request), patientId, body);
  }

  @Put('visit-notes/:noteId')
  @HttpCode(200)
  @Roles('doctor')
  update(@Req() request: AuthedRequest, @Param('noteId') noteId: string, @Body() body: unknown) {
    return this.service.updateNote(principalOf(request), noteId, body);
  }

  @Get('visit-notes/:noteId/history')
  @Roles('doctor')
  history(@Req() request: AuthedRequest, @Param('noteId') noteId: string) {
    return this.service.getHistory(principalOf(request), noteId);
  }
}
