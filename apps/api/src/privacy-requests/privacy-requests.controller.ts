import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentPrincipal } from '../auth/current-principal.decorator';
import { Principal } from '../auth/principal';
import { Roles } from '../auth/roles.decorator';
import { PrivacyRequestType } from './privacy-request';
import { PrivacyRequestsService } from './privacy-requests.service';

const TYPES: PrivacyRequestType[] = ['copy', 'erasure'];
const NOTE_MAX = 1000;

/** The name is derived from patient data, so it is cleaned here rather than trusted in the header. */
function attachment(name: string): string {
  return `attachment; filename="${name.replace(/[^A-Za-z0-9._-]/g, '_')}"`;
}

@Controller('privacy-requests')
@UseGuards(AuthGuard)
export class PrivacyRequestsController {
  constructor(private readonly service: PrivacyRequestsService) {}

  @Post()
  @Roles('patient')
  async submit(@CurrentPrincipal() principal: Principal, @Body() body: unknown) {
    const { type, note } = (body ?? {}) as { type?: unknown; note?: unknown };
    if (!TYPES.includes(type as PrivacyRequestType)) {
      throw new BadRequestException('type must be "copy" or "erasure"');
    }
    if (note !== undefined && (typeof note !== 'string' || note.length > NOTE_MAX)) {
      throw new BadRequestException(`note must be text of at most ${NOTE_MAX} characters`);
    }
    // The patient is always the signed-in one; the body cannot name another patient.
    const r = await this.service.submit(principal, {
      type: type as PrivacyRequestType,
      note: note as string | undefined,
    });
    return {
      reference: r.reference,
      type: r.type,
      submittedAt: r.submittedAt,
      dueAt: r.dueAt,
      status: r.status,
    };
  }

  @Get('mine')
  @Roles('patient')
  mine(@CurrentPrincipal() principal: Principal) {
    return this.service.listMine(principal);
  }

  @Get()
  @Roles('admin')
  queue(@Query('type') type?: string, @Query('overdue') overdue?: string) {
    if (type && !TYPES.includes(type as PrivacyRequestType)) {
      throw new BadRequestException('type must be "copy" or "erasure"');
    }
    return this.service.listQueue({
      type: (type || undefined) as PrivacyRequestType | undefined,
      overdue: overdue === 'true',
    });
  }

  @Post(':id/extend')
  @Roles('admin')
  @HttpCode(200)
  extend(@Param('id') id: string) {
    return this.service.extend(id);
  }

  @Post(':id/fulfil')
  @Roles('admin')
  @HttpCode(200)
  fulfil(@Param('id') id: string) {
    return this.service.fulfil(id);
  }

  @Get(':id/copy.pdf')
  @Roles('admin')
  async copyPdf(@Param('id') id: string) {
    const { name, bytes } = await this.service.artefact(id, 'pdf');
    return new StreamableFile(bytes, {
      type: 'application/pdf',
      disposition: attachment(name),
    });
  }

  @Get(':id/copy.json')
  @Roles('admin')
  async copyJson(@Param('id') id: string) {
    const { name, bytes } = await this.service.artefact(id, 'json');
    return new StreamableFile(bytes, {
      type: 'application/json',
      disposition: attachment(name),
    });
  }
}
