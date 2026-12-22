import { useState, useCallback } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { Logo } from '../components/common/Logo.jsx';
import { ImportModal } from '../components/dashboard/ImportModal.jsx';
import { documentService } from '../services/document.service.js';
import { getErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

export function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [creatingDoc, setCreatingDoc] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleCreateDocument = useCallback(async () => {
    if (creatingDoc) return;
    setCreatingDoc(true);
    try {
      const doc = await documentService.create({ title: 'Untitled Document' });
      navigate(`/documents/${doc._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create document'));
    } finally {
      setCreatingDoc(false);
    }
  }, [creatingDoc, navigate, toast]);

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onCreateDocument={handleCreateDocument}
        onOpenImport={() => setImportOpen(true)}
        creatingDoc={creatingDoc}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <Logo size="sm" />
          <div className="w-8" />
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
          <Outlet
            context={{
              openCreateDocument: handleCreateDocument,
              openImportModal: () => setImportOpen(true),
              creatingDoc,
            }}
          />
        </main>
      </div>

      <ImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(doc) => {
          setImportOpen(false);
          toast.success(`Imported "${doc.title}"`);
          navigate(`/documents/${doc._id}`);
        }}
      />
    </div>
  );
}
