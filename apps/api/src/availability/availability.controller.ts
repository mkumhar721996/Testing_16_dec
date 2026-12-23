import { Body, Controller, Delete, ForbiddenException, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthUser } from '../auth/auth.types';
import { AvailabilityService } from './availability.service';
import { Availability, ChangeResult, Clinician } from './availability.types';
import { ClinicianAccessGuard } from './clinician-access.guard';

@Controller('clinicians')
export class AvailabilityController {
  constructor(private readonly service: AvailabilityService) {}

  /** Picker data for admins. */
  @Get()
  list(@CurrentUser() user: AuthUser): Promise<Clinician[]> {
    if (user.role !== 'admin') throw new ForbiddenException();
    return this.service.listClinicians();
  }

  @UseGuards(ClinicianAccessGuard)
  @Get(':id/availability')
  async getAvailability(@Param('id') id: string, @CurrentUser() user: AuthUser): Promise<Availability> {
    // A clinician's own visit registers them, so admins can find them in the picker.
    if (user.role === 'clinician') await this.service.upsertClinician({ id: user.id, name: user.name });
    return this.service.getAvailability(id);
  }

  @UseGuards(ClinicianAccessGuard)
  @Put(':id/weekly-hours')
  setWeeklyHours(@Param('id') id: string, @Body() body: { days?: unknown }): Promise<ChangeResult> {
    return this.service.setWeeklyHours(id, body?.days);
  }

  @UseGuards(ClinicianAccessGuard)
  @Post(':id/exceptions')
  addException(@Param('id') id: string, @Body() body: unknown): Promise<ChangeResult> {
    return this.service.addException(id, body);
  }

  @UseGuards(ClinicianAccessGuard)
  @Delete(':id/exceptions/:exceptionId')
  removeException(@Param('id') id: string, @Param('exceptionId') exceptionId: string): Promise<ChangeResult> {
    return this.service.removeException(id, exceptionId);
  }

  /** Open 30-minute slots; any signed-in user, patients included. */
  @Get(':id/slots')
  async slots(@Param('id') id: string, @Query('date') date: string): Promise<{ date: string; slots: string[] }> {
    return { date, slots: await this.service.getOpenSlots(id, date) };
  }
}
