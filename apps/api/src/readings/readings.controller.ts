import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { READING_TYPES, Reading, ReadingType } from './reading.types';
import { ReadingsService } from './readings.service';

/** Only patients log and view their own readings; staff viewing is a separate story. */
@Controller('readings')
@UseGuards(AuthGuard, RolesGuard)
@Roles('patient')
export class ReadingsController {
  constructor(private readonly readings: ReadingsService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest, @Query('type') type?: string): Promise<Reading[]> {
    if (type !== undefined && !READING_TYPES.includes(type as ReadingType)) {
      throw new BadRequestException({
        errors: [{ field: 'type', code: 'invalid', message: 'Reading type is not valid' }],
      });
    }
    return this.readings.list(req.user.sub, type as ReadingType | undefined);
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: unknown): Promise<Reading> {
    return this.readings.create(req.user.sub, body);
  }

  @Patch(':id')
  update(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown): Promise<Reading> {
    return this.readings.update(id, req.user.sub, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Req() req: AuthenticatedRequest, @Param('id') id: string): Promise<void> {
    await this.readings.delete(id, req.user.sub);
  }
}
