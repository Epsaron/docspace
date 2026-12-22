import { getInitials, getAvatarColor } from '../../utils/format.js';

const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-base',
};

export function Avatar({ name, email, size = 'md', className = '' }) {
  const initials = getInitials(name || email || '?');
  const color = getAvatarColor(email || name || '');
  return (
    <div
      title={name ? `${name}${email ? ` (${email})` : ''}` : email}
      className={`${SIZES[size] || SIZES.md} ${color} rounded-full inline-flex items-center justify-center font-semibold shrink-0 select-none ${className}`}
    >
      {initials}
    </div>
  );
}
