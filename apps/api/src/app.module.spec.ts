import { Test } from '@nestjs/testing';
import { AppModule } from './app.module';
import { InMemoryResultsRepository } from './results/in-memory-results.repository';
import { RESULTS_REPOSITORY } from './results/results.repository';

describe('AppModule', () => {
  it('boots and binds the results repository', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    expect(moduleRef.get(RESULTS_REPOSITORY)).toBeInstanceOf(InMemoryResultsRepository);
  });
});
