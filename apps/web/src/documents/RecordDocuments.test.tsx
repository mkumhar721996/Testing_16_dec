import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocumentItem, DocumentList, RecordRole } from './documents-api';
import * as api from './documents-api';
import { RecordDocuments } from './RecordDocuments';

vi.mock('./documents-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./documents-api')>()),
  listDocuments: vi.fn(),
  uploadDocument: vi.fn(),
  removeDocument: vi.fn(),
  fetchDocumentContent: vi.fn(),
}));

const mocked = vi.mocked(api);
const NOW = new Date('2026-12-22T09:00:00Z');

const doc = (over: Partial<DocumentItem>): DocumentItem => ({
  id: 'd1',
  name: 'Chest X-ray',
  kind: 'Scan',
  ext: 'PDF',
  sizeBytes: 2_400_000,
  uploadedBy: 'Dr Amara Okafor',
  uploadedByRole: 'clinician',
  addedAt: '2026-11-18T00:00:00.000Z',
  deletedOn: '2029-11-18',
  ...over,
});

const DOCS = [
  doc({}),
  doc({ id: 'd2', name: 'Full blood count', kind: 'Lab report', sizeBytes: 380_000, addedAt: '2026-09-03T00:00:00.000Z', deletedOn: '2029-09-03' }),
  doc({ id: 'd3', name: 'Knee MRI', ext: 'JPG', addedAt: '2023-12-31T00:00:00.000Z', deletedOn: '2027-01-09' }),
];

const listFor = (role: RecordRole, documents = DOCS): DocumentList => ({
  access: { role, canUpload: role === 'clinician' || role === 'patient', canRemove: role === 'clinician' },
  documents,
});

const forbidden = (message: string) => new api.DocumentsApiError(403, message);

const renderScreen = async (role: RecordRole = 'clinician', documents = DOCS) => {
  mocked.listDocuments.mockResolvedValue(listFor(role, documents));
  render(<RecordDocuments patientId="p1" patientName="Marcus Delaney" now={() => NOW} />);
  await screen.findByRole('table');
};

const openUpload = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Upload document' }));
  return screen.findByRole('complementary', { name: 'Upload document' });
};

const choose = (drawer: HTMLElement, file: File) =>
  fireEvent.change(within(drawer).getByLabelText('File'), { target: { files: [file] } });

const submit = (drawer: HTMLElement) =>
  fireEvent.click(within(drawer).getByRole('button', { name: 'Upload document' }));

describe('RecordDocuments', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows a loading skeleton while the list loads', () => {
    mocked.listDocuments.mockReturnValue(new Promise(() => {}));
    const { container } = render(<RecordDocuments patientId="p1" patientName="Marcus Delaney" />);
    expect(container.querySelector('.skeleton')).not.toBeNull();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('lists the documents with the retention notice and the days left (AC7)', async () => {
    await renderScreen();
    expect(screen.getByRole('heading', { level: 1, name: 'Marcus Delaney: documents' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('kept for 3 years');
    expect(screen.getByText('Signed in as a clinician')).toBeInTheDocument();
    expect(screen.getByText('3 documents')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Deleted on' })).toBeInTheDocument();
    expect(screen.getByText('in 18 days')).toBeInTheDocument();
    expect(screen.getAllByText(/^in \d+ days$/)).toHaveLength(1);
  });

  it('shows the empty state with a next step for a clinician', async () => {
    mocked.listDocuments.mockResolvedValue(listFor('clinician', []));
    render(<RecordDocuments patientId="p1" patientName="Marcus Delaney" />);
    expect(await screen.findByText('No documents on this record')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload the first document' })).toBeInTheDocument();
  });

  it('shows an error with Retry that reloads', async () => {
    mocked.listDocuments.mockRejectedValueOnce(new api.DocumentsApiError(500, ''));
    render(<RecordDocuments patientId="p1" patientName="Marcus Delaney" />);
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the documents.");
    mocked.listDocuments.mockResolvedValue(listFor('clinician'));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(mocked.listDocuments).toHaveBeenCalledTimes(2);
  });

  it("shows no document names when the record can't be seen (AC4)", async () => {
    mocked.listDocuments.mockRejectedValue(forbidden("You can't see this record."));
    render(<RecordDocuments patientId="p1" patientName="Marcus Delaney" />);
    expect(await screen.findByText("You can't see this record.")).toBeInTheDocument();
    expect(screen.getByText('No documents to show')).toBeInTheDocument();
    expect(screen.queryByText('Chest X-ray')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Upload document' })).toBeNull();
  });

  it('hides Upload for a viewer', async () => {
    await renderScreen('viewer');
    expect(screen.getByText('Signed in as a staff member with read access')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload document' })).toBeNull();
  });

  describe('view', () => {
    it('opens an image document in the View drawer (AC3)', async () => {
      await renderScreen('viewer', [doc({ id: 'd4', name: 'Rash photo', ext: 'PNG' })]);
      mocked.fetchDocumentContent.mockResolvedValue(new Blob(['x'], { type: 'image/png' }));
      URL.createObjectURL = vi.fn(() => 'blob:fake');
      URL.revokeObjectURL = vi.fn();
      fireEvent.click(screen.getByRole('button', { name: 'Rash photo' }));
      expect(await screen.findByRole('img', { name: 'Preview of the document content' })).toBeInTheDocument();
      expect(mocked.fetchDocumentContent).toHaveBeenCalledWith('p1', 'd4');
      const drawer = screen.getByRole('complementary', { name: 'Document' });
      expect(within(drawer).getByText('Deleted on')).toBeInTheDocument();
      fireEvent.click(within(drawer).getByRole('button', { name: 'Close' }));
      expect(screen.queryByRole('complementary', { name: 'Document' })).toBeNull();
    });

    it('shows a PDF in a frame (AC3)', async () => {
      await renderScreen();
      mocked.fetchDocumentContent.mockResolvedValue(new Blob(['x'], { type: 'application/pdf' }));
      URL.createObjectURL = vi.fn(() => 'blob:fake');
      URL.revokeObjectURL = vi.fn();
      fireEvent.click(screen.getByRole('button', { name: 'Chest X-ray' }));
      expect(await screen.findByTitle('Preview of the document content')).toHaveAttribute('src', 'blob:fake');
    });
  });

  describe('upload', () => {
    it('attaches a document for a clinician (AC1)', async () => {
      await renderScreen();
      mocked.uploadDocument.mockResolvedValue(
        doc({ id: 'dn', name: 'Allergy test results', sizeBytes: 540_000, addedAt: NOW.toISOString(), deletedOn: '2029-12-22' }),
      );
      const drawer = await openUpload();
      choose(drawer, new File(['%PDF-'], 'Allergy test results.pdf', { type: 'application/pdf' }));
      submit(drawer);
      expect(await screen.findByRole('status')).toHaveTextContent("Allergy test results (PDF, 540 KB) is now on Marcus Delaney's record.");
      expect(screen.getByRole('button', { name: 'Allergy test results' })).toBeInTheDocument();
      expect(screen.getByText('New')).toBeInTheDocument();
      expect(screen.queryByRole('complementary', { name: 'Upload document' })).toBeNull();
      expect(mocked.uploadDocument).toHaveBeenCalledWith('p1', expect.any(File), 'Scan');
    });

    it('attaches a document for a patient (AC2)', async () => {
      await renderScreen('patient');
      mocked.uploadDocument.mockResolvedValue(doc({ id: 'dn', name: 'Allergy test results', uploadedByRole: 'patient' }));
      const drawer = await openUpload();
      choose(drawer, new File(['%PDF-'], 'a.pdf', { type: 'application/pdf' }));
      submit(drawer);
      expect(await screen.findByText(/is now on your record/)).toBeInTheDocument();
    });

    it('shows the server message when the type is rejected and adds no row (AC8)', async () => {
      await renderScreen();
      mocked.uploadDocument.mockRejectedValue(
        new api.DocumentsApiError(415, 'a.tiff is a TIFF file. Upload a PDF, JPG or PNG instead. Nothing was added to the record.'),
      );
      const drawer = await openUpload();
      choose(drawer, new File(['II*'], 'a.pdf', { type: 'application/pdf' }));
      submit(drawer);
      expect(await within(drawer).findByRole('alert')).toHaveTextContent('Upload a PDF, JPG or PNG');
      expect(screen.getByLabelText('File')).toHaveClass('is-invalid');
      expect(screen.getByText('3 documents')).toBeInTheDocument();
    });

    it('shows the server message when the file is too large (AC9)', async () => {
      await renderScreen();
      mocked.uploadDocument.mockRejectedValue(new api.DocumentsApiError(413, 'big.pdf is 14.6 MB. The limit is 10 MB.'));
      const drawer = await openUpload();
      choose(drawer, new File(['x'], 'big.pdf', { type: 'application/pdf' }));
      submit(drawer);
      expect(await within(drawer).findByRole('alert')).toHaveTextContent('The limit is 10 MB.');
      expect(screen.getByText('3 documents')).toBeInTheDocument();
    });

    it('checks for a file, type and size before uploading', async () => {
      await renderScreen();
      const drawer = await openUpload();
      submit(drawer);
      expect(await within(drawer).findByRole('alert')).toHaveTextContent('Choose a file to upload.');
      choose(drawer, new File(['x'], 'a.tiff'));
      submit(drawer);
      expect(await within(drawer).findByRole('alert')).toHaveTextContent("a.tiff isn't a PDF, JPG or PNG");
      const big = new File(['x'], 'big.pdf');
      Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 });
      choose(drawer, big);
      submit(drawer);
      expect(await within(drawer).findByRole('alert')).toHaveTextContent('big.pdf is over 10 MB');
      expect(mocked.uploadDocument).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('removes after confirming (AC5)', async () => {
      await renderScreen();
      mocked.removeDocument.mockResolvedValue(undefined);
      fireEvent.click(screen.getByRole('button', { name: 'Remove Full blood count' }));
      const modal = await screen.findByRole('dialog');
      fireEvent.click(within(modal).getByRole('button', { name: 'Remove document' }));
      await waitFor(() => expect(screen.queryByText('Full blood count')).not.toBeInTheDocument());
      expect(screen.getByRole('status')).toHaveTextContent('Document removed.');
      expect(mocked.removeDocument).toHaveBeenCalledWith('p1', 'd2');
    });

    it('keeps the document when the clinician cancels', async () => {
      await renderScreen();
      fireEvent.click(screen.getByRole('button', { name: 'Remove Full blood count' }));
      fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(mocked.removeDocument).not.toHaveBeenCalled();
    });

    it.each([
      ['patient', 'Only clinicians can remove documents. Ask your care team to remove it.'],
      ['viewer', "Only the patient's clinicians can remove documents."],
    ] as const)('shows the refusal to a %s and keeps the row (AC6, AC11)', async (role, message) => {
      await renderScreen(role);
      mocked.removeDocument.mockRejectedValue(forbidden(message));
      fireEvent.click(screen.getByRole('button', { name: 'Remove Full blood count' }));
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Removal refused.');
      expect(alert).toHaveTextContent(message);
      expect(screen.getByText('Full blood count')).toBeInTheDocument();
      expect(alert).toHaveFocus();
    });
  });
});
