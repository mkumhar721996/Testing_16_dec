import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

test('renders the home screen title', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(renderer.toJSON())).toContain('Mobile App');
});
