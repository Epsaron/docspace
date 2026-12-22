import { useState, useRef } from 'react';
import { Upload, FileText, X, AlertCircle } from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { Button } from '../common/Button.jsx';
import { Input } from '../common/Input.jsx';
import { documentService } from '../../services/document.service.js';
import { getErrorMessage } from '../../services/api.js';
import { formatFileSize } from '../../utils/format.js';

const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const SUPPORTED_EXTENSIONS = ['.txt', '.md'];

export function ImportModal({ isOpen, onClose, onImported }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const reset = () => {
    setSelectedFile(null);
    setTitle('');
    setError('');
    setDragging(false);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    if (uploading) return;
    reset();
    onClose?.();
  };

  const validateAndSelectFile = (file) => {
    setError('');
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isSupported = SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!isSupported) {
      setSelectedFile(null);
      setError('Unsupported file format. Please select a .txt or .md file.');
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setError('The selected file is empty.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setSelectedFile(null);
      setError('File exceeds the 2 MB maximum size limit.');
      return;
    }

    setSelectedFile(file);
    const baseName = file.name.replace(/\.(txt|md)$/i, '').replace(/[_-]+/g, ' ').trim();
    setTitle(baseName || 'Imported Document');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please choose a .txt or .md file to import.');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const doc = await documentService.importFile(selectedFile, title);
      reset();
      onImported?.(doc);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to import file'));
      setUploading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import Document"
      subtitle="Convert a plain text or Markdown file into an editable DocSpace document."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!selectedFile ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              validateAndSelectFile(file);
            }}
            onClick={() => inputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
              dragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
              <Upload size={20} />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Click to choose a file or drag and drop
            </p>
            <p className="text-xs text-slate-500 mt-1.5">
              Supported types: <span className="font-semibold text-slate-700">.txt</span>,{' '}
              <span className="font-semibold text-slate-700">.md</span> &bull; Maximum size:{' '}
              <span className="font-semibold text-slate-700">2 MB</span>
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
              className="hidden"
              data-testid="import-file-input"
            />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <FileText size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{selectedFile.name}</p>
                <p className="text-xs text-slate-500">{formatFileSize(selectedFile.size)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedFile(null);
                setTitle('');
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
              aria-label="Remove selected file"
              disabled={uploading}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {selectedFile && (
          <Input
            label="Document title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter a title for the imported document"
            maxLength={200}
            required
          />
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-700"
          >
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleClose} disabled={uploading}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            loading={uploading}
            disabled={!selectedFile}
            leftIcon={<Upload size={14} />}
          >
            Import &amp; Open
          </Button>
        </div>
      </form>
    </Modal>
  );
}
