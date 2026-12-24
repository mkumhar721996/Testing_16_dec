interface Props {
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteReadingModal({ busy, onConfirm, onCancel }: Props) {
  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <div className="modal" role="alertdialog" aria-labelledby="del-title" aria-describedby="del-body">
        <h2 id="del-title" className="text-lg">
          Delete this reading?
        </h2>
        <p id="del-body">
          This removes the reading from your history on the web and mobile apps. You can't undo this.
        </p>
        <div className="cluster">
          <button className="btn btn-danger" type="button" disabled={busy} onClick={onConfirm}>
            Delete reading
          </button>
          <button className="btn btn-secondary" type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}
