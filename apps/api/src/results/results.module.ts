import { Module } from '@nestjs/common';
import { InMemoryResultsRepository } from './in-memory-results.repository';
import { ResultsController } from './results.controller';
import { RESULTS_REPOSITORY } from './results.repository';
import { ResultsService } from './results.service';

@Module({
  controllers: [ResultsController],
  providers: [ResultsService, { provide: RESULTS_REPOSITORY, useClass: InMemoryResultsRepository }],
})
export class ResultsModule {}
