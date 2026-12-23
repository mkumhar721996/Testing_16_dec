import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { PrivacyRequestsService } from './privacy-requests.service';

/** Only an admin may export or delete personal data; the guard refuses everyone else before any record is touched. */
@Controller('patients/:patientId/record')
@UseGuards(AuthGuard)
@Roles('admin')
export class RecordDataController {
  constructor(private readonly service: PrivacyRequestsService) {}

  @Get('export')
  export(@Param('patientId') patientId: string) {
    return this.service.exportRecord(patientId);
  }

  @Delete()
  delete(@Param('patientId') patientId: string) {
    return this.service.deleteRecord(patientId);
  }
}
