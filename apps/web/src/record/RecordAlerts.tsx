export function ReviewFlagAlert({ flagged }: { flagged: boolean }) {
  if (flagged) {
    return (
      <div className="alert alert-warning" role="status">
        <span>
          <strong>Possible duplicate – review needed.</strong> Same first name, last name and date of birth as another
          record. This record was saved as entered.
        </span>
      </div>
    );
  }
  return (
    <div className="alert alert-info" role="status">
      Only one record exists for this patient. No duplicate review flag.
    </div>
  );
}

export function PatientNotice() {
  return (
    <div className="alert alert-info" role="status">
      You are viewing your own record. Your care team maintains history, allergies and conditions; you can update your
      contact details.
    </div>
  );
}

export function SavedAlert({ version }: { version: number }) {
  return (
    <div className="alert alert-success" role="status">
      Changes saved. Record is now version {version} and shows your update.
    </div>
  );
}

export function ConflictAlert({ onReload }: { onReload: () => void }) {
  return (
    <div className="alert alert-danger" role="alert">
      <div className="stack-sm">
        <strong>Your changes were not saved.</strong>
        <span>
          Someone saved this record after you opened it. Reload the record to see their change, then make your update
          again.
        </span>
        <div className="cluster">
          <button className="btn btn-primary btn-sm" type="button" onClick={onReload}>
            Reload record
          </button>
        </div>
      </div>
    </div>
  );
}
