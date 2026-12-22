import { FileText } from 'lucide-react';

export function Logo({ size = 'md', showSubtitle = false }) {
  const iconWrap =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
      ? 'w-10 h-10 rounded-xl'
      : 'w-8 h-8 rounded-lg';
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 20 : 17;
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconWrap} bg-indigo-600 text-white flex items-center justify-center shadow-sm`}
      >
        <FileText size={iconSize} strokeWidth={2.2} />
      </div>
      <div className="leading-tight">
        <div className={`${textSize} font-semibold tracking-tight text-slate-900`}>
          Doc<span className="text-indigo-600">Space</span>
        </div>
        {showSubtitle && (
          <div className="text-[11px] font-medium text-slate-500 -mt-0.5">
            Collaborative Workspace
          </div>
        )}
      </div>
    </div>
  );
}
