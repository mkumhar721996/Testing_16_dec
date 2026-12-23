import { Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { CurrentPrincipal, Principal } from '../auth/principal';
import { MedicationListDto, PatientSummaryDto } from './medication.dto';
import { MedicationsService } from './medications.service';

const CHANGE_REFUSED = 'Medications cannot be changed by patients or caregivers';
const ITEM_PATHS = ['patients/:patientId/medications', 'patients/:patientId/medications/:medicationId'];

@Controller()
export class MedicationsController {
  constructor(private readonly service: MedicationsService) {}

  @Get('me/patients')
  patients(@CurrentPrincipal() principal: Principal): Promise<PatientSummaryDto[]> {
    return this.service.listPatients(principal);
  }

  @Get('patients/:patientId/medications')
  list(@CurrentPrincipal() principal: Principal, @Param('patientId') patientId: string): Promise<MedicationListDto> {
    return this.service.listCurrent(principal, patientId);
  }

  @Post(ITEM_PATHS)
  add(): never {
    throw new ForbiddenException(CHANGE_REFUSED);
  }

  @Put(ITEM_PATHS)
  replace(): never {
    throw new ForbiddenException(CHANGE_REFUSED);
  }

  @Patch(ITEM_PATHS)
  change(): never {
    throw new ForbiddenException(CHANGE_REFUSED);
  }

  @Delete(ITEM_PATHS)
  remove(): never {
    throw new ForbiddenException(CHANGE_REFUSED);
  }
}
