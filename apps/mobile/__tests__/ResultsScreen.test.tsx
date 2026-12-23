import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import ResultsScreen from '../src/screens/ResultsScreen';

const lab = {
  id: 'r1',
  name: 'Full blood count',
  type: 'lab',
  takenOn: '2026-12-18',
  value: 'Haemoglobin 128 g/L',
  flag: 'in_range',
  reviewedBy: 'Dr. Priya Nair',
  reviewedAt: '2026-12-19',
  comment: 'Within normal limits. No action needed.',
};
const test = { ...lab, id: 'r2', name: 'Chest X-ray', type: 'test', flag: 'out_of_range' };

function mockFetch(...responses: Array<{ ok: boolean; body?: unknown }>) {
  const fn = jest.fn();
  responses.forEach((r) => fn.mockResolvedValueOnce({ ok: r.ok, json: async () => r.body }));
  (globalThis as unknown as { fetch: unknown }).fetch = fn;
  return fn;
}

async function render() {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<ResultsScreen />);
  });
  return renderer;
}

const text = (r: TestRenderer.ReactTestRenderer) => JSON.stringify(r.toJSON());

// The first render lazily loads and transforms react-native components; on a cold
// Jest cache that alone can exceed the 5s default (warm runs take ~0.5s).
jest.setTimeout(30000);

describe('ResultsScreen', () => {
  it('shows a reviewed result with status and reviewer', async () => {
    mockFetch({ ok: true, body: [lab] });
    const renderer = await render();
    expect(text(renderer)).toContain('Full blood count');
    expect(text(renderer)).toContain('Haemoglobin 128 g/L');
    expect(text(renderer)).toContain('In range');
    expect(text(renderer)).toContain('Reviewed 19 Dec 2026');
  });

  it('opens the detail with the clinician comment', async () => {
    mockFetch({ ok: true, body: [lab] });
    const renderer = await render();
    expect(text(renderer)).not.toContain('Clinician comment');
    await act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'View Full blood count from 18 Dec 2026' }).props.onPress();
    });
    expect(text(renderer)).toContain('Clinician comment');
    expect(text(renderer)).toContain('Within normal limits. No action needed.');
  });

  it('filters by type', async () => {
    mockFetch({ ok: true, body: [lab, test] });
    const renderer = await render();
    expect(text(renderer)).toContain('Out of range');
    await act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'Lab results' }).props.onPress();
    });
    expect(text(renderer)).not.toContain('Chest X-ray');
    expect(text(renderer)).toContain('Full blood count');
  });

  it('shows the empty state', async () => {
    mockFetch({ ok: true, body: [] });
    expect(text(await render())).toContain('No results to show yet.');
  });

  it('shows loading, then an error with Retry that refetches', async () => {
    const fetchMock = mockFetch({ ok: false }, { ok: true, body: [lab] });
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<ResultsScreen />);
    });
    expect(text(renderer)).toContain('Loading your results…');
    await act(async () => {});
    expect(text(renderer)).toContain('Your results did not load.');
    await act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'Retry' }).props.onPress();
    });
    expect(text(renderer)).toContain('Full blood count');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
