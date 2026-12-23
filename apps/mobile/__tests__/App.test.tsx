import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

test('renders the My medications screen', async () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => new Promise(() => {}));
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(renderer.toJSON())).toContain('My medications');
});
