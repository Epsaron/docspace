import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import {
  Plus,
  Upload,
  Search,
  LayoutGrid,
  List,
  FileText,
  Users,
  Clock,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { documentService } from '../services/document.service.js';
import { getErrorMessage } from '../services/api.js';
import { getFirstName } from '../utils/format.js';
import { Button } from '../components/common/Button.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { DocumentCard } from '../components/dashboard/DocumentCard.jsx';
import { DocumentTable } from '../components/dashboard/DocumentTable.jsx';
import { RenameModal } from '../components/dashboard/RenameModal.jsx';
import { ShareModal } from '../components/editor/ShareModal.jsx';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openCreateDocument, openImportModal, creatingDoc } = useOutletContext() || {};

  const activeView = searchParams.get('view') || 'mine';

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 260);
  const [layout, setLayout] = useState(() => {
    try {
      return localStorage.getItem('docspace_layout') || 'grid';
    } catch {
      return 'grid';
    }
  });

  const [myDocs, setMyDocs] = useState([]);
  const [sharedDocs, setSharedDocs] = useState([]);
  const [recentDocs, setRecentDocs] = useState([]);
  const [trashDocs, setTrashDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [renameTarget, setRenameTarget] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);

  const toggleLayout = (next) => {
    setLayout(next);
    try {
      localStorage.setItem('docspace_layout', next);
    } catch {
      // Ignore storage error
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {};

    try {
      if (activeView === 'trash') {
        const trashed = await documentService.listTrash(params);
        setTrashDocs(trashed);
      } else if (activeView === 'shared') {
        const shared = await documentService.listSharedWithMe(params);
        setSharedDocs(shared);
      } else if (activeView === 'recent') {
        const recent = await documentService.listRecent(24);
        const q = debouncedSearch.trim().toLowerCase();
        setRecentDocs(q ? recent.filter((d) => d.title.toLowerCase().includes(q)) : recent);
      } else {
        // 'mine' overview loads My Documents + Shared with Me + Recent for clear distinction
        const [owned, shared, recent] = await Promise.all([
          documentService.list(params),
          documentService.listSharedWithMe(params),
          documentService.listRecent(4),
        ]);
        setMyDocs(owned);
        setSharedDocs(shared);
        setRecentDocs(recent);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load documents'));
    } finally {
      setLoading(false);
    }
  }, [activeView, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpen = (doc) => {
    navigate(`/documents/${doc._id}`);
  };

  const handleRename = async (docId, newTitle) => {
    const updated = await documentService.rename(docId, newTitle);
    const patchList = (list) =>
      list.map((d) => (d._id === docId ? { ...d, title: updated.title, updatedAt: updated.updatedAt } : d));
    setMyDocs(patchList);
    setRecentDocs(patchList);
    toast.success('Document renamed');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const isPermanent = activeView === 'trash' || deleteTarget.isTrashed;
    setDeleteBusy(true);
    try {
      await documentService.remove(deleteTarget._id, { permanent: isPermanent });
      toast.success(
        isPermanent ? `"${deleteTarget.title}" permanently deleted` : `"${deleteTarget.title}" moved to Trash`
      );
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete document'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleRestore = async (doc) => {
    try {
      await documentService.restore(doc._id);
      toast.success(`Restored "${doc.title}"`);
      setTrashDocs((prev) => prev.filter((d) => d._id !== doc._id));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not restore document'));
    }
  };

  const handleEmptyTrash = async () => {
    setDeleteBusy(true);
    try {
      const res = await documentService.emptyTrash();
      toast.success(`Permanently deleted ${res.deletedCount} document${res.deletedCount === 1 ? '' : 's'}`);
      setTrashDocs([]);
      setEmptyTrashOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not empty Trash'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const renderDocs = (docs, { isTrash = false } = {}) => {
    if (layout === 'table') {
      return (
        <DocumentTable
          documents={docs}
          isTrash={isTrash}
          onOpen={handleOpen}
          onRename={(doc) => setRenameTarget(doc)}
          onShare={(doc) => setShareTarget(doc)}
          onDelete={(doc) => setDeleteTarget(doc)}
          onRestore={handleRestore}
        />
      );
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {docs.map((doc) => (
          <DocumentCard
            key={doc._id}
            doc={doc}
            isTrash={isTrash}
            onOpen={handleOpen}
            onRename={(d) => setRenameTarget(d)}
            onShare={(d) => setShareTarget(d)}
            onDelete={(d) => setDeleteTarget(d)}
            onRestore={handleRestore}
          />
        ))}
      </div>
    );
  };

  const viewMeta = {
    mine: {
      title: `Welcome back, ${getFirstName(user?.name)}`,
      subtitle: 'Create, organize, and collaborate on your workspace documents.',
    },
    shared: {
      title: 'Shared with Me',
      subtitle: 'Documents shared with you by teammates, along with your access level.',
    },
    recent: {
      title: 'Recent Documents',
      subtitle: 'Quickly pick up where you left off across owned and shared files.',
    },
    trash: {
      title: 'Trash',
      subtitle: 'Restore deleted documents or permanently remove them from your workspace.',
    },
  }[activeView] || {
    title: 'Documents',
    subtitle: '',
  };

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{viewMeta.title}</h1>
          <p className="text-sm text-slate-500 mt-1">{viewMeta.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {activeView === 'trash' ? (
            trashDocs.length > 0 && (
              <Button
                variant="dangerGhost"
                size="sm"
                leftIcon={<Trash2 size={15} />}
                onClick={() => setEmptyTrashOpen(true)}
              >
                Empty Trash
              </Button>
            )
          ) : (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Upload size={15} />}
                onClick={openImportModal}
              >
                Import
              </Button>
              <Button
                size="sm"
                loading={creatingDoc}
                leftIcon={<Plus size={16} />}
                onClick={openCreateDocument}
              >
                Create New Document
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Search & Layout Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by title..."
            aria-label="Search documents by title"
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-card"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="inline-flex items-center self-start sm:self-auto rounded-lg border border-slate-200 bg-white p-0.5 shadow-card">
          <button
            type="button"
            onClick={() => toggleLayout('grid')}
            aria-label="Grid view"
            aria-pressed={layout === 'grid'}
            className={`p-1.5 rounded-md transition-colors ${
              layout === 'grid'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            onClick={() => toggleLayout('table')}
            aria-label="Table view"
            aria-pressed={layout === 'table'}
            className={`p-1.5 rounded-md transition-colors ${
              layout === 'table'
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <Button variant="secondary" size="xs" onClick={loadData}>
            Retry
          </Button>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <Spinner label="Loading documents..." />
      ) : activeView === 'trash' ? (
        trashDocs.length === 0 ? (
          <EmptyState
            icon={<Trash2 size={22} />}
            title={searchQuery ? 'No matching documents in Trash' : 'Trash is empty'}
            description={
              searchQuery
                ? 'Try a different search term.'
                : 'Documents you delete will appear here so you can restore them anytime.'
            }
          />
        ) : (
          renderDocs(trashDocs, { isTrash: true })
        )
      ) : activeView === 'shared' ? (
        sharedDocs.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title={searchQuery ? 'No matching shared documents' : 'Nothing shared with you yet'}
            description={
              searchQuery
                ? 'Try adjusting your search query.'
                : 'When someone shares a document with your email address, it will show up right here.'
            }
          />
        ) : (
          renderDocs(sharedDocs)
        )
      ) : activeView === 'recent' ? (
        recentDocs.length === 0 ? (
          <EmptyState
            icon={<Clock size={22} />}
            title={searchQuery ? 'No matching recent documents' : 'No recent documents'}
            description="Create a new document or open a shared one to see your activity here."
            action={
              !searchQuery && (
                <Button size="sm" leftIcon={<Plus size={15} />} onClick={openCreateDocument}>
                  Create New Document
                </Button>
              )
            }
          />
        ) : (
          renderDocs(recentDocs)
        )
      ) : (
        /* Default 'mine' view: Recent + My Documents + Shared with Me */
        <div className="space-y-9">
          {/* Quick Recent strip when user has documents and isn't searching */}
          {!debouncedSearch.trim() && recentDocs.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Clock size={15} className="text-slate-400" />
                  Recent
                </h2>
                <button
                  type="button"
                  onClick={() => setSearchParams({ view: 'recent' })}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View all
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recentDocs.slice(0, 4).map((doc) => (
                  <button
                    key={doc._id}
                    type="button"
                    onClick={() => handleOpen(doc)}
                    className="flex items-center gap-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-card-hover p-3 text-left transition-all shadow-card"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {doc.permission === 'owner' ? 'Owned by you' : `${doc.permission} • ${doc.owner?.name || 'Shared'}`}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* My Documents section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <FileText size={15} className="text-slate-400" />
                My Documents
                <span className="text-xs font-medium text-slate-400">({myDocs.length})</span>
              </h2>
            </div>

            {myDocs.length === 0 ? (
              <EmptyState
                icon={<FileText size={22} />}
                title={searchQuery ? 'No matching documents found' : 'Create your first document'}
                description={
                  searchQuery
                    ? `No documents owned by you match "${searchQuery}".`
                    : 'Start with a blank page or import a .txt / .md file to begin writing and collaborating.'
                }
                action={
                  !searchQuery && (
                    <>
                      <Button
                        size="sm"
                        leftIcon={<Plus size={15} />}
                        loading={creatingDoc}
                        onClick={openCreateDocument}
                      >
                        Create New Document
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Upload size={15} />}
                        onClick={openImportModal}
                      >
                        Import Document
                      </Button>
                    </>
                  )
                }
              />
            ) : (
              renderDocs(myDocs)
            )}
          </section>

          {/* Shared with Me preview section */}
          {sharedDocs.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Users size={15} className="text-slate-400" />
                  Shared with Me
                  <span className="text-xs font-medium text-slate-400">({sharedDocs.length})</span>
                </h2>
                {sharedDocs.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setSearchParams({ view: 'shared' })}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    View all
                  </button>
                )}
              </div>
              {renderDocs(sharedDocs.slice(0, 6))}
            </section>
          )}
        </div>
      )}

      {/* Modals */}
      <RenameModal
        isOpen={Boolean(renameTarget)}
        document={renameTarget}
        onClose={() => setRenameTarget(null)}
        onRename={handleRename}
      />

      <ShareModal
        isOpen={Boolean(shareTarget)}
        document={shareTarget}
        onClose={() => setShareTarget(null)}
        onSharesChanged={loadData}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleteBusy}
        title={activeView === 'trash' ? 'Delete document permanently?' : 'Move document to Trash?'}
        message={
          activeView === 'trash'
            ? `"${deleteTarget?.title}" and all its sharing permissions will be permanently deleted. This action cannot be undone.`
            : `"${deleteTarget?.title}" will be moved to Trash and hidden from collaborators until restored.`
        }
        confirmLabel={activeView === 'trash' ? 'Delete Forever' : 'Move to Trash'}
      />

      <ConfirmModal
        isOpen={emptyTrashOpen}
        onClose={() => setEmptyTrashOpen(false)}
        onConfirm={handleEmptyTrash}
        loading={deleteBusy}
        title="Empty Trash?"
        message="All documents in Trash and their sharing records will be permanently deleted. This action cannot be undone."
        confirmLabel="Empty Trash"
      />
    </div>
  );
}
