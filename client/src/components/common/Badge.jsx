const STYLES = {
  owner: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  editor: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  viewer: 'bg-slate-100 text-slate-600 border-slate-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200/70',
  warning: 'bg-amber-50 text-amber-700 border-amber-200/70',
};

export function Badge({ variant = 'viewer', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize leading-4 whitespace-nowrap ${
        STYLES[variant] || STYLES.viewer
      } ${className}`}
    >
      {children}
    </span>
  );
}
