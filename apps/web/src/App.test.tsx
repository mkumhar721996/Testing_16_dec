import { render, screen } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { App } from './App';
import * as api from './documents/documents-api';

vi.mock('./documents/documents-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./documents/documents-api')>()),
  listDocuments: vi.fn(),
}));

describe('App', () => {
  afterEach(() => window.history.pushState({}, '', '/'));

  it('renders the heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Web App' })).toBeInTheDocument();
  });

  it('renders the documents screen on /patients/:id/documents', async () => {
    vi.mocked(api.listDocuments).mockResolvedValue({
      access: { role: 'clinician', canUpload: true, canRemove: true },
      documents: [],
    });
    window.history.pushState({}, '', '/patients/p1/documents');
    render(<App />);
    expect(await screen.findByText('No documents on this record')).toBeInTheDocument();
    expect(api.listDocuments).toHaveBeenCalledWith('p1');
    expect(screen.queryByRole('heading', { name: 'Web App' })).toBeNull();
  });
});
