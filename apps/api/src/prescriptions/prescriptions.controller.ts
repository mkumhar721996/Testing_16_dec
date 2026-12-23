import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthUser, Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { parseCreatePrescription } from './dto';
import { PrescriptionsService } from './prescriptions.service';
import { Prescription } from './types';

@Controller('patients/:patientId/prescriptions')
@UseGuards(AuthGuard, RolesGuard)
export class PrescriptionsController {
  constructor(private readonly service: PrescriptionsService) {}

  @Post()
  @Roles('doctor')
  async create(
    @Param('patientId') patientId: string,
    @Body() body: unknown,
    @Req() req: { user: AuthUser },
  ): Promise<Prescription> {
    const dto = parseCreatePrescription(body);
    const result = await this.service.create(req.user, patientId, dto);
    if (result.status === 'interaction') {
      throw new ConflictException({ code: 'interaction_found', interactions: result.interactions });
    }
    return result.prescription;
  }

  @Get()
  @Roles('doctor', 'patient')
  list(@Param('patientId') patientId: string, @Req() req: { user: AuthUser }): Promise<Prescription[]> {
    const { roles, patientId: ownId } = req.user;
    if (!roles.includes('doctor') && ownId !== patientId) {
      throw new ForbiddenException('You can only see your own medications.');
    }
    return this.service.list(patientId);
  }
}
