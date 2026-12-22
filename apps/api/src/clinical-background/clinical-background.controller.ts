import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/record-access.policy';
import { ClinicalBackgroundService, EntryDto } from './clinical-background.service';

@Controller('patients/:patientId/clinical-background')
export class ClinicalBackgroundController {
  constructor(private readonly service: ClinicalBackgroundService) {}

  @Get()
  getRecord(@CurrentUser() user: AuthUser, @Param('patientId', ParseUUIDPipe) patientId: string) {
    return this.service.getRecord(user, patientId);
  }

  @Post('entries')
  addEntry(
    @CurrentUser() user: AuthUser,
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Body() dto: EntryDto,
  ) {
    return this.service.addEntry(user, patientId, dto);
  }

  @Patch('entries/:entryId')
  updateEntry(
    @CurrentUser() user: AuthUser,
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: EntryDto,
  ) {
    return this.service.updateEntry(user, patientId, entryId, dto);
  }

  @Get('export')
  exportEntries(@CurrentUser() user: AuthUser, @Param('patientId', ParseUUIDPipe) patientId: string) {
    return this.service.exportEntries(user, patientId);
  }

  @Delete('entries/:entryId')
  @HttpCode(204)
  async deleteEntry(
    @CurrentUser() user: AuthUser,
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ): Promise<void> {
    await this.service.deleteEntry(user, patientId, entryId);
  }
}
