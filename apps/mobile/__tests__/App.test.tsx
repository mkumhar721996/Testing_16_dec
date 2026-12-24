import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

test('renders the readings screen title', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(renderer.toJSON())).toContain('My health readings');
  await ReactTestRenderer.act(() => renderer.unmount());
});
