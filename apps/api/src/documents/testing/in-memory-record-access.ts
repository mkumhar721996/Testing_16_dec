import { CurrentUser } from '../current-user';
import { RecordAccessService, RecordRole } from '../record-access';

/** Test fake: maps a user id to its role on every record; unknown users get none. */
export class InMemoryRecordAccess implements RecordAccessService {
  constructor(private readonly roles: Record<string, RecordRole>) {}

  async getAccess(user: CurrentUser): Promise<{ role: RecordRole }> {
    return { role: this.roles[user.id] ?? 'none' };
  }
}
