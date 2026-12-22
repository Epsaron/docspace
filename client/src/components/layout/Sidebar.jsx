import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileText,
  Users,
  Clock,
  Trash2,
  User,
  LogOut,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { Logo } from '../common/Logo.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { key: 'mine', label: 'My Documents', icon: FileText, to: '/dashboard?view=mine' },
  { key: 'shared', label: 'Shared with Me', icon: Users, to: '/dashboard?view=shared' },
  { key: 'recent', label: 'Recent Documents', icon: Clock, to: '/dashboard?view=recent' },
  { key: 'trash', label: 'Trash', icon: Trash2, to: '/dashboard?view=trash' },
];

export function Sidebar({
  mobileOpen = false,
  onCloseMobile,
  onCreateDocument,
  onOpenImport,
  creatingDoc = false,
}) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isDashboard = location.pathname === '/dashboard';
  const activeView = isDashboard ? searchParams.get('view') || 'mine' : null;
  const isProfile = location.pathname === '/profile';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200 w-64 select-none">
      {/* Header */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100 shrink-0">
        <Link to="/dashboard" onClick={onCloseMobile} className="focus:outline-none">
          <Logo size="md" showSubtitle />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Primary actions */}
      <div className="px-4 pt-4 pb-3 space-y-2">
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onCreateDocument?.();
          }}
          disabled={creatingDoc}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2.5 px-3.5 shadow-sm transition-colors disabled:opacity-60"
        >
          <Plus size={16} strokeWidth={2.4} />
          {creatingDoc ? 'Creating...' : 'New Document'}
        </button>
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onOpenImport?.();
          }}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-sm font-medium py-2 px-3.5 transition-colors"
        >
          <Upload size={15} />
          Import Document
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto" aria-label="Workspace navigation">
        <p className="px-3 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.key;
          return (
            <Link
              key={item.key}
              to={item.to}
              onClick={onCloseMobile}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                size={17}
                className={active ? 'text-indigo-600' : 'text-slate-400'}
                strokeWidth={active ? 2.2 : 1.9}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Account
          </p>
          <Link
            to="/profile"
            onClick={onCloseMobile}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isProfile
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <User
              size={17}
              className={isProfile ? 'text-indigo-600' : 'text-slate-400'}
              strokeWidth={isProfile ? 2.2 : 1.9}
            />
            <span>User Profile</span>
          </Link>
        </div>
      </nav>

      {/* Footer profile card */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/60">
        <div className="flex items-center gap-2.5 rounded-xl p-2">
          <Avatar name={user?.name} email={user?.email} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full shadow-modal">{navContent}</aside>
        </div>
      )}
    </>
  );
}
