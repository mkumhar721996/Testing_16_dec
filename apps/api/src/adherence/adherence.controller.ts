import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import { DoseDayPassedError, DoseNotFoundError } from './adherence.errors';
import { AdherenceService } from './adherence.service';
import { DoseView, HistoryEntry, Medication } from './adherence.types';
import { CurrentPatientId } from './current-patient.decorator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

@Controller()
export class AdherenceController {
  constructor(private readonly service: AdherenceService) {}

  @Get('medications')
  medications(@CurrentPatientId() patientId: string): Promise<Medication[]> {
    return this.service.listMedications(patientId);
  }

  @Get('doses')
  doses(
    @CurrentPatientId() patientId: string,
    @Query('date') date?: string,
  ): Promise<DoseView[]> {
    if (date !== undefined && !DATE.test(date)) {
      throw new BadRequestException('date must be YYYY-MM-DD');
    }
    return this.service.dosesForDay(patientId, date ?? this.service.todayDate());
  }

  @Put('doses/:doseId/mark')
  @HttpCode(200)
  async mark(
    @CurrentPatientId() patientId: string,
    @Param('doseId') doseId: string,
    @Body() body: { mark?: unknown },
  ): Promise<{ doseId: string; mark: 'taken' | 'missed' }> {
    const mark = body?.mark;
    if (mark !== 'taken' && mark !== 'missed') {
      throw new BadRequestException("mark must be 'taken' or 'missed'");
    }
    try {
      await this.service.markDose(patientId, doseId, mark);
    } catch (err) {
      if (err instanceof DoseNotFoundError) throw new NotFoundException(err.message);
      if (err instanceof DoseDayPassedError) {
        throw new ConflictException({ code: 'DOSE_DAY_PASSED', message: err.message });
      }
      throw err;
    }
    return { doseId, mark };
  }

  @Get('adherence/history')
  history(@CurrentPatientId() patientId: string): Promise<HistoryEntry[]> {
    return this.service.history(patientId);
  }
}
