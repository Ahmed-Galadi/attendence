import { cn, getInitials } from '../../lib/utils';

interface AvatarProps {
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  className?: string;
}

const sizes = {
  sm: { box: 'h-8 w-8 text-xs', dot: 'h-2.5 w-2.5' },
  md: { box: 'h-9 w-9 text-xs', dot: 'h-2.5 w-2.5' },
  lg: { box: 'h-12 w-12 text-base', dot: 'h-3 w-3' },
  xl: { box: 'h-20 w-20 text-2xl', dot: 'h-4 w-4' },
};

export const Avatar = ({ firstName, lastName, avatarUrl, size = 'md', online, className }: AvatarProps) => {
  const s = sizes[size];
  return (
    <div className={cn('relative shrink-0', className)}>
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={`${firstName ?? ''} ${lastName ?? ''}`.trim() || 'Avatar'}
          className={cn('rounded-full object-cover bg-gray-100', s.box)}
        />
      ) : (
        <div className={cn('rounded-full bg-primary-600 flex items-center justify-center font-bold text-white', s.box)}>
          {getInitials(firstName, lastName)}
        </div>
      )}
      {online && (
        <span
          title="Online"
          className={cn('absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-white', s.dot)}
        />
      )}
    </div>
  );
};
