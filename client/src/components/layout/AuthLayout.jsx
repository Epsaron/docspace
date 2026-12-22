import { Link } from 'react-router-dom';
import { ShieldCheck, Users, FileText } from 'lucide-react';
import { Logo } from '../common/Logo.jsx';

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left branding panel on desktop */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] bg-slate-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center shadow-sm">
              <FileText size={19} strokeWidth={2.2} className="text-white" />
            </div>
            <span className="text-xl font-semibold tracking-tight">DocSpace</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            A calm, focused workspace for documents that move teams forward.
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Write with a crisp rich-text editor, import plain text or Markdown notes in seconds, and share securely with viewer or editor permissions.
          </p>
          <div className="space-y-3.5 pt-2">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 shrink-0">
                <FileText size={16} />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Structured Rich-Text Storage</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Powered by TipTap JSON with debounced autosave and full formatting restoration.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 shrink-0">
                <Users size={16} />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Granular Sharing Controls</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Grant viewer or editor access, update roles anytime, or revoke instantly.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 shrink-0">
                <ShieldCheck size={16} />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Server-Enforced Security</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  JWT authentication, bcrypt hashing, and backend authorization on every request.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          DocSpace Collaborative Document Workspace
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="lg:hidden mb-8 flex justify-center">
            <Logo size="lg" />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-card p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
              {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
            </div>
            {children}
          </div>

          {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
