import { cn } from '../../lib/utils';

export const Card = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div
    className={cn(
      'bg-white rounded-xl border border-gray-200/80 shadow-card transition-shadow',
      className
    )}
  >
    {children}
  </div>
);

export const CardHeader = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('px-6 py-4 border-b border-gray-200/80', className)}>{children}</div>
);

export const CardContent = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('px-6 py-4', className)}>{children}</div>
);
