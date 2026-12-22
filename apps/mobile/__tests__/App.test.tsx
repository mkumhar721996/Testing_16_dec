import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';

const profile = {
  id: 'p-1',
  firstName: 'Priya',
  lastName: 'Raman',
  dateOfBirth: '1986-03-14',
  sex: 'Female',
  language: 'English',
  phone: '07700 900123',
  email: 'priya.raman@example.com',
  address: '',
  emergencyContact: '',
  version: 1,
};

// The first render pays the cold react-native transform/module-load cost, which can exceed
// Jest's 5s default on a cold cache (the test itself runs in well under a second warm).
jest.setTimeout(30000);

test('renders the My profile screen title', async () => {
  globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => profile });
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(JSON.stringify(renderer.toJSON())).toContain('My profile');
});
