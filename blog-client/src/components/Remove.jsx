import React, { useRef, useState } from 'react';

export function Remove({ kind, onDelete }) {
  const dialog = useRef();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setBusy(true);
    try {
      await onDelete();
    } catch (e) {
      setBusy(false);
      setError(
        e.response?.status === 403
          ? 'Only the author can delete this.'
          : 'Unable to delete. Please retry.',
      );
    }
  }
  return (
    <>
      <button className="danger" onClick={() => dialog.current.showModal()}>
        Delete {kind}
      </button>
      <dialog
        ref={dialog}
        aria-label={'Delete ' + kind}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2>Delete this {kind}?</h2>
        <p>This action cannot be undone.</p>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button disabled={busy} onClick={() => dialog.current.close()}>
            Cancel
          </button>
          <button disabled={busy} className="danger" onClick={remove}>
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </dialog>
    </>
  );
}
