import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import {
  ArrowLeft,
  Share2,
  Check,
  Loader2,
  AlertCircle,
  Lock,
  Cloud,
  Download,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { documentService } from '../services/document.service.js';
import { getErrorMessage } from '../services/api.js';
import { useDocumentAutosave } from '../hooks/useDocumentAutosave.js';
import { useToast } from '../context/ToastContext.jsx';
import { EditorToolbar } from '../components/editor/EditorToolbar.jsx';
import { ShareModal } from '../components/editor/ShareModal.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { countWordsFromDoc, createEmptyDoc, extractPlainTextFromDoc } from '../utils/tiptap.js';
import { formatRelativeTime } from '../utils/format.js';

export function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [doc, setDoc] = useState(null);
  const [title, setTitle] = useState('');
  const [titleSaving, setTitleSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const hydratedRef = useRef(false);
  const isOwner = doc?.permission === 'owner';
  const canEdit = doc?.permission === 'owner' || doc?.permission === 'editor';

  const {
    saveStatus,
    saveError,
    lastSavedAt,
    setLastSavedAt,
    hasUnsavedChanges,
    scheduleSave,
    flushSave,
    retrySave,
  } = useDocumentAutosave({
    documentId: id,
    canEdit,
    delay: 1100,
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder: 'Start writing your document...',
      }),
    ],
    content: createEmptyDoc(),
    editable: false,
    editorProps: {
      attributes: {
        class: 'focus:outline-none',
        'aria-label': 'Document editor canvas',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      if (!hydratedRef.current) return;
      const json = currentEditor.getJSON();
      setWordCount(countWordsFromDoc(json));
      scheduleSave(json);
    },
  });

  // Load document from backend
  const fetchDocument = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    hydratedRef.current = false;
    try {
      const data = await documentService.getById(id);
      setDoc(data);
      setTitle(data.title);
      setLastSavedAt(data.updatedAt);
      setWordCount(data.wordCount ?? countWordsFromDoc(data.content));
    } catch (err) {
      const status = err.response?.status;
      setLoadError({
        status,
        message: getErrorMessage(err, 'Could not open this document'),
      });
    } finally {
      setLoading(false);
    }
  }, [id, setLastSavedAt]);

  useEffect(() => {
    fetchDocument();
  }, [fetchDocument]);

  // Hydrate TipTap editor once both document & editor instance are ready
  useEffect(() => {
    if (!editor || !doc) return;
    hydratedRef.current = false;
    editor.setEditable(doc.permission === 'owner' || doc.permission === 'editor');
    editor.commands.setContent(doc.content || createEmptyDoc(), false);
    setWordCount(countWordsFromDoc(doc.content || createEmptyDoc()));
    // Allow subsequent updates to trigger autosave
    const raf = requestAnimationFrame(() => {
      hydratedRef.current = true;
    });
    return () => cancelAnimationFrame(raf);
  }, [editor, doc?._id, doc?.permission]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ctrl+S / Cmd+S manual save shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (canEdit) {
          flushSave().then((ok) => {
            if (ok) toast.success('Document saved', 1800);
          });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canEdit, flushSave, toast]);

  const handleRenameCommit = async () => {
    if (!isOwner || !doc) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(doc.title);
      return;
    }
    if (trimmed === doc.title) return;

    setTitleSaving(true);
    try {
      const updated = await documentService.rename(doc._id, trimmed);
      setDoc((prev) => (prev ? { ...prev, title: updated.title, updatedAt: updated.updatedAt } : prev));
      setLastSavedAt(updated.updatedAt);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to rename document'));
      setTitle(doc.title);
    } finally {
      setTitleSaving(false);
    }
  };

  const handleBackClick = async () => {
    if (!hasUnsavedChanges) {
      navigate('/dashboard');
      return;
    }
    const ok = await flushSave();
    if (ok) {
      navigate('/dashboard');
    } else {
      setLeaveConfirmOpen(true);
    }
  };

  const handleExportTxt = () => {
    if (!editor || !doc) return;
    const text = extractPlainTextFromDoc(editor.getJSON());
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title.replace(/[^\w\- ]+/g, '').trim() || 'document'}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <Spinner fullScreen label="Opening document..." />;
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-card p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={24} />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">
            {loadError.status === 403
              ? 'Access Denied'
              : loadError.status === 404
              ? 'Document Not Found'
              : 'Unable to Open Document'}
          </h1>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">{loadError.message}</p>
          <div className="mt-6 flex items-center justify-center gap-2.5">
            <Link to="/dashboard">
              <Button variant="primary" size="sm" leftIcon={<ArrowLeft size={15} />}>
                Back to Dashboard
              </Button>
            </Link>
            {loadError.status !== 403 && loadError.status !== 404 && (
              <Button variant="secondary" size="sm" onClick={fetchDocument}>
                Retry
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col">
      {/* Top Editor Header */}
      <header className="no-print sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleBackClick}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="min-w-0 flex-1 max-w-md flex items-center gap-2">
            {isOwner ? (
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleRenameCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                aria-label="Document title"
                maxLength={200}
                className="w-full min-w-0 text-sm sm:text-base font-semibold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-white rounded-md px-2 py-1 focus:outline-none truncate transition-colors"
              />
            ) : (
              <h1
                className="text-sm sm:text-base font-semibold text-slate-900 truncate px-1"
                title={doc?.title}
              >
                {doc?.title}
              </h1>
            )}
            {titleSaving && <Loader2 size={14} className="animate-spin text-slate-400 shrink-0" />}
          </div>

          <Badge variant={doc?.permission || 'viewer'} className="hidden md:inline-flex">
            {doc?.permission === 'viewer' && <Lock size={10} />}
            {doc?.permission}
          </Badge>
        </div>

        {/* Right actions & save status */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Autosave status */}
          {canEdit && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium">
              {saveStatus === 'saving' ? (
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Loader2 size={13} className="animate-spin" />
                  Saving...
                </span>
              ) : saveStatus === 'unsaved' ? (
                <span className="inline-flex items-center gap-1.5 text-amber-600">
                  <Cloud size={13} />
                  Unsaved
                </span>
              ) : saveStatus === 'error' ? (
                <button
                  type="button"
                  onClick={retrySave}
                  className="inline-flex items-center gap-1.5 text-rose-600 hover:underline"
                  title={saveError || 'Failed to save changes'}
                >
                  <AlertCircle size={13} />
                  Retry save
                </button>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 text-emerald-600"
                  title={lastSavedAt ? `Saved ${formatRelativeTime(lastSavedAt)}` : 'Saved'}
                >
                  <Check size={13} strokeWidth={2.5} />
                  Saved
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleExportTxt}
            title="Download as .txt"
            aria-label="Download as text file"
            className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <Download size={16} />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            title="Print document"
            aria-label="Print document"
            className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <Printer size={16} />
          </button>

          {isOwner && (
            <Button
              size="sm"
              leftIcon={<Share2 size={14} />}
              onClick={() => setShareOpen(true)}
            >
              Share
            </Button>
          )}
        </div>
      </header>

      {/* Viewer read-only banner */}
      {!canEdit && (
        <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-medium text-amber-800 flex items-center justify-center gap-2">
          <Lock size={13} />
          <span>
            You have <span className="font-semibold">View only</span> access to this document shared by{' '}
            <span className="font-semibold">{doc?.owner?.name}</span>.
          </span>
        </div>
      )}

      {/* Save error banner on mobile/desktop */}
      {saveStatus === 'error' && (
        <div
          role="alert"
          className="no-print bg-rose-50 border-b border-rose-200 px-4 py-2 text-xs text-rose-700 flex items-center justify-center gap-3"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle size={14} />
            {saveError || 'Changes could not be saved.'}
          </span>
          <button
            type="button"
            onClick={retrySave}
            className="font-semibold underline hover:text-rose-900"
          >
            Retry now
          </button>
        </div>
      )}

      {/* TipTap Toolbar (hidden for viewers) */}
      {canEdit && <EditorToolbar editor={editor} disabled={!canEdit} />}

      {/* Paper Editing Canvas */}
      <main className="flex-1 py-6 sm:py-10 px-3 sm:px-6 overflow-y-auto">
        <div className="docspace-paper docspace-editor max-w-[820px] mx-auto bg-white border border-slate-200/80 rounded-xl shadow-paper px-6 sm:px-14 py-10 sm:py-14 min-h-[75vh]">
          <EditorContent editor={editor} />
        </div>
      </main>

      {/* Subtle status footer */}
      <footer className="no-print h-9 bg-white border-t border-slate-200 px-4 sm:px-6 flex items-center justify-between text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
          {!isOwner && doc?.owner?.name && (
            <span className="hidden sm:inline">&bull; Owner: {doc.owner.name}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {lastSavedAt && <span>Updated {formatRelativeTime(lastSavedAt)}</span>}
          {canEdit && <span className="hidden sm:inline text-slate-400">Ctrl+S to save</span>}
        </div>
      </footer>

      {/* Sharing Modal (Owner only) */}
      {isOwner && (
        <ShareModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          document={doc}
          onSharesChanged={() => {
            // Keep document details fresh
            documentService.getById(id).then(setDoc).catch(() => {});
          }}
        />
      )}

      {/* Unsaved changes leave confirmation */}
      <ConfirmModal
        isOpen={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        onConfirm={() => navigate('/dashboard')}
        title="Unsaved changes"
        message="Some recent edits could not be saved to the server. Leave anyway and risk losing them?"
        confirmLabel="Leave without saving"
        cancelLabel="Stay in editor"
      />
    </div>
  );
}
