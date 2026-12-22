import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  UserPlus,
  Trash2,
  AlertCircle,
  Loader2,
  Crown,
  Search,
  Check,
  Users,
  X,
} from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { Button } from '../common/Button.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { shareService } from '../../services/share.service.js';
import { userService } from '../../services/user.service.js';
import { getErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';

function getDisplayUsername(user) {
  if (!user) return '';
  if (user.username) return user.username;
  return user.email ? user.email.split('@')[0] : '';
}

export function ShareModal({ isOpen, onClose, document, onSharesChanged }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [eligibleUsers, setEligibleUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState('');

  const [selectedUserId, setSelectedUserId] = useState('');
  const [permission, setPermission] = useState('viewer');

  const [shares, setShares] = useState([]);
  const [loadingShares, setLoadingShares] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingShareId, setUpdatingShareId] = useState(null);
  const [error, setError] = useState('');

  const toast = useToast();

  const loadShareData = useCallback(async () => {
    if (!document?._id) return;
    setLoadingShares(true);
    setLoadingUsers(true);
    setError('');
    setUsersError('');

    const [sharesResult, usersResult] = await Promise.allSettled([
      shareService.list(document._id),
      userService.listEligible(),
    ]);

    if (sharesResult.status === 'fulfilled') {
      setShares(sharesResult.value);
    } else {
      setError(getErrorMessage(sharesResult.reason, 'Failed to load current collaborators'));
    }
    setLoadingShares(false);

    if (usersResult.status === 'fulfilled') {
      setEligibleUsers(usersResult.value);
    } else {
      setUsersError(getErrorMessage(usersResult.reason, 'Failed to load registered users'));
    }
    setLoadingUsers(false);
  }, [document?._id]);

  useEffect(() => {
    if (isOpen && document?._id) {
      setSearchQuery('');
      setSelectedUserId('');
      setPermission('viewer');
      setError('');
      setUsersError('');
      loadShareData();
    }
  }, [isOpen, document?._id, loadShareData]);

  const sharedUserMap = useMemo(() => {
    const map = new Map();
    shares.forEach((share) => {
      if (share.sharedWith?._id) {
        map.set(share.sharedWith._id.toString(), share.permission);
      }
    });
    return map;
  }, [shares]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return eligibleUsers;
    return eligibleUsers.filter((user) => {
      const name = (user.name || '').toLowerCase();
      const email = (user.email || '').toLowerCase();
      const username = getDisplayUsername(user).toLowerCase();
      return name.includes(q) || email.includes(q) || username.includes(q);
    });
  }, [eligibleUsers, searchQuery]);

  const selectedUser = useMemo(
    () => eligibleUsers.find((u) => u._id === selectedUserId) || null,
    [eligibleUsers, selectedUserId]
  );

  const handleShare = async (e) => {
    e.preventDefault();
    if (!selectedUser) {
      setError('Please select a registered user from the list below');
      return;
    }

    if (sharedUserMap.has(selectedUser._id.toString())) {
      setError(`${selectedUser.name} already has access. Update their permission below instead.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const created = await shareService.share(document._id, {
        recipientId: selectedUser._id,
        permission,
      });
      setShares((prev) => [created, ...prev]);
      setSelectedUserId('');
      toast.success(`Shared with ${created.sharedWith?.name || selectedUser.name} as ${permission}`);
      onSharesChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not share document'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePermissionChange = async (shareId, nextPermission) => {
    setUpdatingShareId(shareId);
    setError('');
    try {
      const updated = await shareService.updatePermission(document._id, shareId, nextPermission);
      setShares((prev) => prev.map((s) => (s._id === shareId ? updated : s)));
      toast.success('Permission updated');
      onSharesChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update permission'));
    } finally {
      setUpdatingShareId(null);
    }
  };

  const handleRevoke = async (share) => {
    setUpdatingShareId(share._id);
    setError('');
    try {
      await shareService.revoke(document._id, share._id);
      setShares((prev) => prev.filter((s) => s._id !== share._id));
      toast.success(`Removed access for ${share.sharedWith?.name || 'user'}`);
      onSharesChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to revoke access'));
    } finally {
      setUpdatingShareId(null);
    }
  };

  if (!document) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Share "${document.title}"`}
      subtitle="Select a registered DocSpace user and assign Viewer or Editor access."
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        {/* Recipient Selection Form */}
        <form onSubmit={handleShare} className="space-y-3">
          {/* Search filter */}
          <div className="relative">
            <label htmlFor="share-user-search" className="sr-only">
              Search registered users
            </label>
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="share-user-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (error) setError('');
              }}
              placeholder="Filter registered users by name, username, or email..."
              className="w-full rounded-lg border border-slate-200 hover:border-slate-300 bg-white pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear user search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Registered users list */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden">
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Users size={12} />
                Registered Users
              </span>
              {!loadingUsers && !usersError && (
                <span>{filteredUsers.length}</span>
              )}
            </div>

            <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 bg-white">
              {loadingUsers ? (
                <div className="flex items-center justify-center py-6 text-slate-400 text-sm gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Loading registered users...
                </div>
              ) : usersError ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs text-rose-600">{usersError}</p>
                  <Button variant="secondary" size="xs" onClick={loadShareData}>
                    Retry
                  </Button>
                </div>
              ) : eligibleUsers.length === 0 ? (
                <div className="p-5 text-center space-y-1">
                  <p className="text-xs font-medium text-slate-700">
                    No other registered users yet
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Ask a teammate to create a DocSpace account, and they will appear here automatically.
                  </p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-5 text-center">
                  <p className="text-xs text-slate-500">
                    No registered users match &ldquo;{searchQuery.trim()}&rdquo;.
                  </p>
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const existingPermission = sharedUserMap.get(user._id?.toString());
                  const isAlreadyShared = Boolean(existingPermission);
                  const isSelected = selectedUserId === user._id;
                  const username = getDisplayUsername(user);

                  return (
                    <button
                      key={user._id}
                      type="button"
                      disabled={isAlreadyShared}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedUserId(isSelected ? '' : user._id);
                        if (error) setError('');
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                        isAlreadyShared
                          ? 'bg-slate-50/70 opacity-70 cursor-not-allowed'
                          : isSelected
                          ? 'bg-indigo-50/80 ring-1 ring-inset ring-indigo-300'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={user.name} email={user.email} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {user.name}
                            </p>
                            {username && (
                              <span className="text-[11px] text-slate-400 truncate shrink-0">
                                @{username}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>

                      {isAlreadyShared ? (
                        <span className="text-[11px] font-medium text-slate-500 bg-slate-100 border border-slate-200 rounded-full px-2 py-0.5 capitalize shrink-0">
                          {existingPermission}
                        </span>
                      ) : isSelected ? (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-indigo-600 opacity-0 group-hover:opacity-100 shrink-0">
                          Select
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Selected recipient + permission + Share button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
            <div className="text-xs text-slate-600 min-w-0 truncate">
              {selectedUser ? (
                <span>
                  Selected: <span className="font-semibold text-slate-900">{selectedUser.name}</span>{' '}
                  <span className="text-slate-400">({selectedUser.email})</span>
                </span>
              ) : (
                <span className="text-slate-400">Select a user above to grant access</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="share-permission" className="sr-only">
                Permission level
              </label>
              <select
                id="share-permission"
                value={permission}
                onChange={(e) => setPermission(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>

              <Button
                type="submit"
                size="sm"
                loading={submitting}
                disabled={!selectedUser}
                leftIcon={<UserPlus size={15} />}
                className="px-4"
              >
                Share
              </Button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700"
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* People with access */}
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            People with access
          </h3>

          <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
            {/* Document owner */}
            <div className="flex items-center justify-between gap-3 py-1.5">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={document.owner?.name} email={document.owner?.email} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {document.owner?.name}{' '}
                    <span className="text-xs text-slate-400 font-normal">(You)</span>
                  </p>
                  <p className="text-xs text-slate-500 truncate">{document.owner?.email}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/70 rounded-full px-2.5 py-1 shrink-0">
                <Crown size={12} />
                Owner
              </span>
            </div>

            {loadingShares ? (
              <div className="flex items-center justify-center py-5 text-slate-400 text-sm gap-2">
                <Loader2 size={16} className="animate-spin" />
                Loading collaborators...
              </div>
            ) : shares.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 rounded-xl px-3.5 py-3 border border-slate-100">
                Only you have access to this document. Select a user above to collaborate.
              </p>
            ) : (
              shares.map((share) => {
                const busy = updatingShareId === share._id;
                const username = getDisplayUsername(share.sharedWith);
                return (
                  <div key={share._id} className="flex items-center justify-between gap-3 py-1.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={share.sharedWith?.name}
                        email={share.sharedWith?.email}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {share.sharedWith?.name}
                          </p>
                          {username && (
                            <span className="text-[11px] text-slate-400 truncate shrink-0">
                              @{username}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">{share.sharedWith?.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        aria-label={`Permission for ${share.sharedWith?.name}`}
                        value={share.permission}
                        disabled={busy}
                        onChange={(e) => handlePermissionChange(share._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-50"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                      </select>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRevoke(share)}
                        title="Revoke access"
                        aria-label={`Revoke access for ${share.sharedWith?.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
