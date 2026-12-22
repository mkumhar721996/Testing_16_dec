import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotImplementedException,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { AuthedRequest } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { PatientDto } from './patient.dto';
import { PatientsService } from './patients.service';

@Controller('patients')
export class PatientsController {
  constructor(private readonly service: PatientsService) {}

  @Get('me')
  @Roles('patient')
  getOwn(@Req() req: AuthedRequest): Promise<PatientDto> {
    return this.service.getOwn(req.principal);
  }

  @Patch('me')
  @Roles('patient')
  updateOwn(@Req() req: AuthedRequest, @Body() body: unknown): Promise<PatientDto> {
    return this.service.updateOwn(req.principal, body);
  }

  @Post()
  @Roles('clinician', 'admin')
  create(@Req() req: AuthedRequest, @Body() body: unknown): Promise<PatientDto> {
    return this.service.create(req.principal, body);
  }

  @Get(':id')
  @Roles('patient', 'clinician')
  getById(@Req() req: AuthedRequest, @Param('id') id: string): Promise<PatientDto> {
    return this.service.getById(req.principal, id);
  }

  @Patch(':id')
  @Roles('patient', 'clinician')
  update(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<PatientDto> {
    return this.service.update(req.principal, id, body);
  }

  // Admin-only; the real export and erasure belong to a later story.
  @Post(':id/export')
  @HttpCode(501)
  @Roles('admin')
  exportData(): never {
    throw new NotImplementedException();
  }

  @Delete(':id')
  @Roles('admin')
  remove(): never {
    throw new NotImplementedException();
  }
}
