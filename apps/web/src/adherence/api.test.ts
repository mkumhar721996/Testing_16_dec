import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDoses, getHistory, getMedications, markDose, setAccessTokenProvider } from './api';

describe('adherence api client', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => [] });
    vi.stubGlobal('fetch', fetchMock);
    setAccessTokenProvider(async () => 'fake-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the bearer token on every call', async () => {
    await getMedications();
    await getDoses('2026-12-24');
    await getHistory();
    await markDose('m1:2026-12-24:08:00', 'taken');
    expect(fetchMock).toHaveBeenCalledTimes(4);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init.headers.Authorization).toBe('Bearer fake-token');
    }
  });

  it('calls the contract routes', async () => {
    await getDoses('2026-12-24');
    await markDose('m1:2026-12-24:08:00', 'missed');
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/doses\?date=2026-12-24$/);
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/doses\/m1%3A2026-12-24%3A08%3A00\/mark$/);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'PUT', body: '{"mark":"missed"}' });
  });

  it('throws on a failed response', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 409, json: async () => ({ code: 'DOSE_DAY_PASSED' }) });
    await expect(markDose('x', 'taken')).rejects.toMatchObject({ status: 409, code: 'DOSE_DAY_PASSED' });
  });
});
