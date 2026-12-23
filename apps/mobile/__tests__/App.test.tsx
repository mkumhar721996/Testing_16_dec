import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

// The first render lazily loads and transforms react-native components; on a cold
// Jest cache that alone can exceed the 5s default (warm runs take ~0.5s).
jest.setTimeout(30000);

test('renders the My results screen', async () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, json: async () => [] });
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(renderer.toJSON())).toContain('My results');
});
