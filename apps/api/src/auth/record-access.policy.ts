import { Inject, Injectable } from '@nestjs/common';

export interface AuthUser {
  sub: string;
  name: string;
  roles: string[];
  patientId?: string;
}

export const CARE_TEAM_DIRECTORY = Symbol('CARE_TEAM_DIRECTORY');

export interface CareTeamDirectory {
  isAssigned(clinicianId: string, patientId: string): Promise<boolean>;
}

@Injectable()
export class RecordAccessPolicy {
  constructor(@Inject(CARE_TEAM_DIRECTORY) private readonly careTeam: CareTeamDirectory) {}

  isAdmin(user: AuthUser): boolean {
    return user.roles.includes('admin');
  }

  private isOnCareTeam(user: AuthUser, patientId: string): Promise<boolean> {
    return user.roles.includes('clinician')
      ? this.careTeam.isAssigned(user.sub, patientId)
      : Promise.resolve(false);
  }

  async canView(user: AuthUser, patientId: string): Promise<boolean> {
    if (this.isAdmin(user)) return true;
    if (user.roles.includes('patient') && user.patientId === patientId) return true;
    return this.isOnCareTeam(user, patientId);
  }

  /** Only a clinician on the patient's care team edits; patients never do. */
  canEdit(user: AuthUser, patientId: string): Promise<boolean> {
    return this.isOnCareTeam(user, patientId);
  }
}
