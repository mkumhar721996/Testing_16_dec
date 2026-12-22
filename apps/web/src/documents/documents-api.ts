export type DocumentKind = 'Scan' | 'Lab report' | 'Image';
export type RecordRole = 'clinician' | 'patient' | 'viewer' | 'none';

export interface DocumentItem {
  id: string;
  name: string;
  kind: DocumentKind;
  ext: 'PDF' | 'JPG' | 'PNG';
  sizeBytes: number;
  uploadedBy: string;
  uploadedByRole: string;
  addedAt: string;
  deletedOn: string;
}

export interface DocumentList {
  access: { role: RecordRole; canUpload: boolean; canRemove: boolean };
  documents: DocumentItem[];
}

export type DocumentsErrorKind = 'unauthorized' | 'forbidden' | 'too-large' | 'unsupported' | 'other';

const KIND_BY_STATUS: Record<number, DocumentsErrorKind> = {
  401: 'unauthorized',
  403: 'forbidden',
  413: 'too-large',
  415: 'unsupported',
};

export class DocumentsApiError extends Error {
  readonly kind: DocumentsErrorKind;

  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.kind = KIND_BY_STATUS[status] ?? 'other';
  }
}

type TokenGetter = () => Promise<string | undefined>;
let getAccessToken: TokenGetter = async () => undefined;

/** The sign-in code supplies the bearer token; there is no Auth0 SDK in the app yet. */
export function setAccessTokenGetter(getter: TokenGetter): void {
  getAccessToken = getter;
}

const baseUrl = (patientId: string) => `/patients/${encodeURIComponent(patientId)}/documents`;

async function send(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch(url, { ...init, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new DocumentsApiError(response.status, typeof body.message === 'string' ? body.message : '');
  }
  return response;
}

export async function listDocuments(patientId: string): Promise<DocumentList> {
  return (await send(baseUrl(patientId))).json();
}

export async function uploadDocument(patientId: string, file: File, kind: DocumentKind): Promise<DocumentItem> {
  const body = new FormData();
  body.append('kind', kind);
  body.append('file', file);
  return (await send(baseUrl(patientId), { method: 'POST', body })).json();
}

export async function fetchDocumentContent(patientId: string, id: string): Promise<Blob> {
  return (await send(`${baseUrl(patientId)}/${encodeURIComponent(id)}/content`)).blob();
}

export async function removeDocument(patientId: string, id: string): Promise<void> {
  await send(`${baseUrl(patientId)}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
