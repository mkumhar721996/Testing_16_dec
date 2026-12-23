import { InMemoryAvailabilityRepository } from './in-memory-availability.repository';
import { runRepositoryContract } from './availability.repository.contract';

runRepositoryContract('InMemoryAvailabilityRepository', async () => ({
  repo: new InMemoryAvailabilityRepository(),
}));
