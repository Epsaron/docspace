import { FileText, Pencil, Share2, Trash2, RotateCcw, Users } from 'lucide-react';
import { Badge } from '../common/Badge.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { formatRelativeTime, formatFullDateTime } from '../../utils/format.js';

export function DocumentTable({
  documents,
  isTrash = false,
  onOpen,
  onRename,
  onShare,
  onDelete,
  onRestore,
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
              <th className="py-3 pl-5 pr-3">Document</th>
              <th className="py-3 px-3 hidden sm:table-cell">Owner</th>
              <th className="py-3 px-3">Access</th>
              <th className="py-3 px-3 hidden md:table-cell">
                {isTrash ? 'Deleted' : 'Last Modified'}
              </th>
              <th className="py-3 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.map((doc) => {
              const isOwner = doc.permission === 'owner';
              const ownerName = doc.owner?.name || 'Unknown';
              return (
                <tr key={doc._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pl-5 pr-3">
                    <button
                      type="button"
                      disabled={isTrash}
                      onClick={() => !isTrash && onOpen?.(doc)}
                      className={`flex items-center gap-3 text-left min-w-0 max-w-xs sm:max-w-md ${
                        isTrash ? 'cursor-default' : 'group cursor-pointer'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                          {doc.title}
                        </p>
                        {isOwner && doc.sharedCount > 0 && !isTrash && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Users size={11} /> Shared with {doc.sharedCount}
                          </span>
                        )}
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-3 hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <Avatar name={ownerName} email={doc.owner?.email} size="xs" />
                      <span className="text-slate-600 truncate max-w-[140px]">
                        {isOwner ? 'You' : ownerName}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <Badge variant={doc.permission || 'owner'}>{doc.permission || 'owner'}</Badge>
                  </td>
                  <td
                    className="py-3 px-3 text-slate-500 hidden md:table-cell whitespace-nowrap"
                    title={formatFullDateTime(isTrash ? doc.trashedAt : doc.updatedAt)}
                  >
                    {formatRelativeTime(isTrash ? doc.trashedAt || doc.updatedAt : doc.updatedAt)}
                  </td>
                  <td className="py-3 pl-3 pr-5">
                    <div className="flex items-center justify-end gap-1">
                      {!isTrash ? (
                        isOwner ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onRename?.(doc)}
                              title="Rename"
                              aria-label={`Rename ${doc.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onShare?.(doc)}
                              title="Share"
                              aria-label={`Share ${doc.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                            >
                              <Share2 size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete?.(doc)}
                              title="Move to Trash"
                              aria-label={`Delete ${doc.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpen?.(doc)}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 px-2.5 py-1 rounded-md hover:bg-indigo-50 transition-colors"
                          >
                            Open
                          </button>
                        )
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onRestore?.(doc)}
                            title="Restore"
                            aria-label={`Restore ${doc.title}`}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <RotateCcw size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete?.(doc)}
                            title="Delete Forever"
                            aria-label={`Permanently delete ${doc.title}`}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
