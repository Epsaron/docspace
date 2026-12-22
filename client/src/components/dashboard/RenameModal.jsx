import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal.jsx';
import { Input } from '../common/Input.jsx';
import { Button } from '../common/Button.jsx';
import { getErrorMessage } from '../../services/api.js';

export function RenameModal({ isOpen, document, onClose, onRename }) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && document) {
      setTitle(document.title || '');
      setError('');
    }
  }, [isOpen, document]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Document title cannot be empty');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onRename(document._id, trimmed);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not rename document'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rename Document" maxWidth="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Document title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          error={error}
          maxLength={200}
          autoFocus
          placeholder="Untitled Document"
        />
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={saving}>
            Save Title
          </Button>
        </div>
      </form>
    </Modal>
  );
}
