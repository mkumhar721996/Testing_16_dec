export interface CurrentUser {
  id: string;
  roles: string[];
  /** Display name stored as "added by"; falls back to the id. */
  name?: string;
}
