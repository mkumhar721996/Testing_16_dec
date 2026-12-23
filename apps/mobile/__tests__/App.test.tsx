import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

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
