import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DocumentsApiError,
  fetchDocumentContent,
  listDocuments,
  removeDocument,
  setAccessTokenGetter,
  uploadDocument,
} from './documents-api';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('documents-api', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setAccessTokenGetter(async () => 'fake-token');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends the bearer token and returns the list', async () => {
    fetchMock.mockResolvedValue(json(200, { access: { role: 'clinician' }, documents: [] }));
    const result = await listDocuments('p1');
    expect(result.access.role).toBe('clinician');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/patients/p1/documents');
    expect(init.headers.Authorization).toBe('Bearer fake-token');
  });

  it('uploads as multipart with the kind', async () => {
    fetchMock.mockResolvedValue(json(201, { id: 'd1' }));
    const file = new File(['%PDF-'], 'a.pdf', { type: 'application/pdf' });
    await uploadDocument('p1', file, 'Scan');
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect((init.body as FormData).get('kind')).toBe('Scan');
    expect((init.body as FormData).get('file')).toBeInstanceOf(File);
  });

  it.each([
    [413, 'too-large', 'The limit is 10 MB.'],
    [415, 'unsupported', 'Upload a PDF, JPG or PNG instead.'],
    [403, 'forbidden', 'Not allowed.'],
    [401, 'unauthorized', 'Sign in.'],
  ])('maps %i to a typed error carrying the server message', async (status, kind, message) => {
    fetchMock.mockResolvedValue(json(status, { message }));
    const file = new File(['x'], 'a.pdf');
    const error = await uploadDocument('p1', file, 'Scan').catch((e) => e);
    expect(error).toBeInstanceOf(DocumentsApiError);
    expect(error).toMatchObject({ kind, status, message });
  });

  it('maps other failures to an "other" error', async () => {
    fetchMock.mockResolvedValue(json(500, {}));
    await expect(listDocuments('p1')).rejects.toMatchObject({ kind: 'other', status: 500 });
  });

  it('removes with DELETE and fetches content as a blob', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await removeDocument('p1', 'd1');
    expect(fetchMock.mock.calls[0][0]).toBe('/patients/p1/documents/d1');
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');

    fetchMock.mockResolvedValueOnce(new Response('bytes', { status: 200, headers: { 'Content-Type': 'image/png' } }));
    const blob = await fetchDocumentContent('p1', 'd1');
    expect(blob.type).toBe('image/png');
  });
});
