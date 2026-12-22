import { useState, useRef, useEffect } from 'react';
import {
  FileText,
  MoreVertical,
  Pencil,
  Share2,
  Trash2,
  RotateCcw,
  Users,
  ExternalLink,
} from 'lucide-react';
import { Badge } from '../common/Badge.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { formatRelativeTime, formatFullDateTime } from '../../utils/format.js';

export function DocumentCard({
  doc,
  isTrash = false,
  onOpen,
  onRename,
  onShare,
  onDelete,
  onRestore,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const ownerName = doc.owner?.name || 'Unknown';
  const isOwner = doc.permission === 'owner';

  return (
    <div
      className={`group relative flex flex-col rounded-2xl bg-white border border-slate-200 shadow-card transition-all duration-150 ${
        isTrash ? 'opacity-90 hover:opacity-100' : 'hover:border-slate-300 hover:shadow-card-hover'
      }`}
    >
      {/* Clickable preview header */}
      <button
        type="button"
        onClick={() => !isTrash && onOpen?.(doc)}
        disabled={isTrash}
        className={`text-left w-full px-4 pt-4 pb-3 border-b border-slate-100 rounded-t-2xl bg-slate-50/60 transition-colors ${
          isTrash ? 'cursor-default' : 'hover:bg-indigo-50/30 cursor-pointer'
        }`}
      >
        <div className="h-20 overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shadow-sm shrink-0">
              <FileText size={16} />
            </div>
            <Badge variant={doc.permission || 'owner'}>{doc.permission || 'owner'}</Badge>
          </div>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mt-2">
            {doc.preview || 'Empty document — click to start writing.'}
          </p>
        </div>
      </button>

      {/* Body & metadata */}
      <div className="px-4 py-3.5 flex-1 flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => !isTrash && onOpen?.(doc)}
              disabled={isTrash}
              className={`text-left font-semibold text-sm text-slate-900 truncate block w-full ${
                isTrash ? 'cursor-default' : 'hover:text-indigo-600 transition-colors'
              }`}
              title={doc.title}
            >
              {doc.title}
            </button>
            <p
              className="text-xs text-slate-500 mt-0.5"
              title={formatFullDateTime(doc.updatedAt)}
            >
              {isTrash
                ? `Trashed ${formatRelativeTime(doc.trashedAt || doc.updatedAt)}`
                : `Edited ${formatRelativeTime(doc.updatedAt)}`}
            </p>
          </div>

          {/* Context menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label={`Actions for ${doc.title}`}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white border border-slate-200 shadow-modal py-1 z-20 text-sm">
                {!isTrash ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpen?.(doc);
                      }}
                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <ExternalLink size={14} className="text-slate-400" />
                      Open
                    </button>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onRename?.(doc);
                          }}
                          className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Pencil size={14} className="text-slate-400" />
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onShare?.(doc);
                          }}
                          className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Share2 size={14} className="text-slate-400" />
                          Share
                        </button>
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onDelete?.(doc);
                          }}
                          className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                        >
                          <Trash2 size={14} />
                          Move to Trash
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onRestore?.(doc);
                      }}
                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <RotateCcw size={14} className="text-emerald-600" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete?.(doc);
                      }}
                      className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <Trash2 size={14} />
                      Delete Forever
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar name={ownerName} email={doc.owner?.email} size="xs" />
            <span className="text-xs text-slate-600 truncate">
              {isOwner ? 'You' : ownerName}
            </span>
          </div>
          {isOwner && doc.sharedCount > 0 && (
            <span
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium"
              title={`Shared with ${doc.sharedCount} ${doc.sharedCount === 1 ? 'person' : 'people'}`}
            >
              <Users size={12} />
              {doc.sharedCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
