import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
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
    await this.ensureClinician(id, user);
    return this.service.getAvailability(id);
  }

  @UseGuards(ClinicianAccessGuard)
  @Put(':id/weekly-hours')
  async setWeeklyHours(
    @Param('id') id: string,
    @Body() body: { days?: unknown },
    @CurrentUser() user: AuthUser,
  ): Promise<ChangeResult> {
    await this.ensureClinician(id, user);
    return this.service.setWeeklyHours(id, body?.days);
  }

  @UseGuards(ClinicianAccessGuard)
  @Post(':id/exceptions')
  async addException(@Param('id') id: string, @Body() body: unknown, @CurrentUser() user: AuthUser): Promise<ChangeResult> {
    await this.ensureClinician(id, user);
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

  /**
   * The rows reference the clinician, so they must exist before anything is written. A clinician's own
   * request registers them (which also lets admins find them in the picker); an admin cannot invent one.
   */
  private async ensureClinician(id: string, user: AuthUser): Promise<void> {
    if (user.role === 'clinician') {
      await this.service.upsertClinician({ id: user.id, name: user.name });
    } else if (!(await this.service.getClinician(id))) {
      throw new NotFoundException('Clinician not found');
    }
  }
}
