import { Body, Controller, Get, HttpCode, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { parseNewPatient, parseSaveBody } from './dto';
import { PrincipalGuard, RequestLike } from './principal.guard';
import { HealthRecord, Principal } from './record.types';
import { RecordsService } from './records.service';

type AuthedRequest = RequestLike & { principal: Principal };

@Controller('patients')
@UseGuards(PrincipalGuard)
export class RecordsController {
  constructor(private readonly records: RecordsService) {}

  @Post()
  @HttpCode(201)
  create(@Req() req: AuthedRequest, @Body() body: unknown): Promise<HealthRecord> {
    return this.records.createPatient(req.principal, parseNewPatient(body));
  }

  @Get(':id/record')
  get(@Req() req: AuthedRequest, @Param('id') id: string): Promise<HealthRecord> {
    return this.records.getRecord(req.principal, id);
  }

  @Patch(':id/record')
  save(@Req() req: AuthedRequest, @Param('id') id: string, @Body() body: unknown): Promise<HealthRecord> {
    return this.records.saveChanges(req.principal, id, parseSaveBody(body));
  }
}
