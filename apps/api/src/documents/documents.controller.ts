import {
  ArgumentsHost,
  BadRequestException,
  Body,
  Catch,
  Controller,
  Delete,
  ExceptionFilter,
  Get,
  HttpCode,
  Param,
  PayloadTooLargeException,
  Post,
  Req,
  Res,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AuthGuard } from './auth.guard';
import { CurrentUser } from './current-user';
import { DOCUMENT_KINDS, DocumentKind, MAX_DOCUMENT_BYTES, TOO_LARGE_MESSAGE, UploadedFile as UploadedFileData } from './document-policy';
import { DocumentsService } from './documents.service';

/** multer stops reading at its limit and cannot say how big the file was, so word the 413 here. */
@Catch(PayloadTooLargeException)
class UploadTooLargeFilter implements ExceptionFilter {
  catch(exception: PayloadTooLargeException, host: ArgumentsHost): void {
    const body = exception.getResponse() as { message: string };
    const message = body.message === 'File too large' ? `This file is over 10 MB. ${TOO_LARGE_MESSAGE}` : body.message;
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(413)
      .json({ statusCode: 413, error: 'Payload Too Large', message });
  }
}

const userOf = (req: Request): CurrentUser => (req as Request & { user: CurrentUser }).user;

@Controller('patients/:patientId/documents')
@UseGuards(AuthGuard)
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list(@Req() req: Request, @Param('patientId') patientId: string) {
    return this.documents.list(userOf(req), patientId);
  }

  @Post()
  @UseFilters(UploadTooLargeFilter)
  // One byte over the limit, so a file of exactly 10 MB passes and a larger one is detected.
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_DOCUMENT_BYTES + 1 } }))
  upload(
    @Req() req: Request,
    @Param('patientId') patientId: string,
    @UploadedFile() file: UploadedFileData | undefined,
    @Body('kind') kind: string,
  ) {
    if (!file) {
      throw new BadRequestException('Choose a file to upload.');
    }
    if (!DOCUMENT_KINDS.includes(kind as DocumentKind)) {
      throw new BadRequestException('Choose a document type: Scan, Lab report or Image.');
    }
    return this.documents.upload(userOf(req), patientId, file, kind as DocumentKind);
  }

  @Get(':id/content')
  async content(
    @Req() req: Request,
    @Res() res: Response,
    @Param('patientId') patientId: string,
    @Param('id') id: string,
  ): Promise<void> {
    const doc = await this.documents.content(userOf(req), patientId, id);
    res
      .status(200)
      .set({
        'Content-Type': doc.mime,
        'Content-Disposition': `inline; filename="${encodeURIComponent(doc.name)}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      })
      .send(doc.bytes);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: Request, @Param('patientId') patientId: string, @Param('id') id: string): Promise<void> {
    return this.documents.remove(userOf(req), patientId, id);
  }
}
