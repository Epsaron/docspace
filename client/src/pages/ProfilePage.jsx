import { useState } from 'react';
import { Mail, Calendar, ShieldCheck, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authService } from '../services/auth.service.js';
import { getErrorMessage } from '../services/api.js';
import { formatFullDateTime } from '../utils/format.js';
import { Avatar } from '../components/common/Avatar.jsx';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';

export function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await authService.updateProfile({ name: trimmed });
      updateUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">User Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your DocSpace account details and session.
        </p>
      </div>

      {/* Account overview card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-6 space-y-6">
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
          <Avatar name={user?.name} email={user?.email} size="lg" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 truncate">{user?.name}</h2>
            <p className="text-sm text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            error={error}
            maxLength={80}
          />
          <Input
            label="Email address"
            value={user?.email || ''}
            disabled
            leftIcon={<Mail size={16} />}
            helperText="Your email is used by collaborators when sharing documents with you."
          />

          <div className="pt-1 flex justify-end">
            <Button
              type="submit"
              size="sm"
              loading={saving}
              disabled={name.trim() === (user?.name || '')}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </div>

      {/* Metadata & Session */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">Account Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2.5 text-slate-600">
            <Calendar size={16} className="text-slate-400" />
            <span>
              Member since{' '}
              <span className="font-medium text-slate-900">
                {user?.createdAt ? formatFullDateTime(user.createdAt).split(',')[0] : '—'}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-600">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span>Authenticated via JWT</span>
          </div>
        </div>
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-500">Sign out of DocSpace on this browser.</p>
          <Button
            variant="dangerGhost"
            size="sm"
            leftIcon={<LogOut size={15} />}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
