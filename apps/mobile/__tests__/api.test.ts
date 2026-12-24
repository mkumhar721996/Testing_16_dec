import { getDoses, markDose, setAccessTokenProvider } from '../src/adherence/api';

describe('mobile adherence api client', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => [] });
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    setAccessTokenProvider(async () => 'fake-token');
  });

  it('sends the bearer token and the contract routes', async () => {
    await getDoses('2026-12-24');
    await markDose('m1:2026-12-24:08:00', 'taken');
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/doses\?date=2026-12-24$/);
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/doses\/m1%3A2026-12-24%3A08%3A00\/mark$/);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'PUT', body: '{"mark":"taken"}' });
    for (const [, init] of fetchMock.mock.calls) {
      expect(init.headers.Authorization).toBe('Bearer fake-token');
    }
  });
});
