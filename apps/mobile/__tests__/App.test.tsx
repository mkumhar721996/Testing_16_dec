import React from 'react';
import * as api from '../src/adherence/api';
import App from '../src/App';
import { renderScreen, text } from './helpers';

jest.mock('../src/adherence/api');

test("renders the Today's doses title", async () => {
  jest.mocked(api.getDoses).mockResolvedValue([]);
  const renderer = await renderScreen(<App />);
  expect(text(renderer)).toContain("Today's doses");
});
