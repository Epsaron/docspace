import { Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
        <p className="text-sm text-slate-500 font-medium">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2.5 text-slate-500">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
