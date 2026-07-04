import { type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

type Tone = 'primary' | 'emerald' | 'amber' | 'red' | 'sky' | 'violet' | 'slate';

const tones: Record<Tone, { ring: string; bg: string; text: string }> = {
  primary: { ring: 'ring-primary-100', bg: 'bg-primary-50', text: 'text-primary-600' },
  emerald: { ring: 'ring-emerald-100', bg: 'bg-emerald-50', text: 'text-emerald-600' },
  amber: { ring: 'ring-amber-100', bg: 'bg-amber-50', text: 'text-amber-600' },
  red: { ring: 'ring-red-100', bg: 'bg-red-50', text: 'text-red-600' },
  sky: { ring: 'ring-sky-100', bg: 'bg-sky-50', text: 'text-sky-600' },
  violet: { ring: 'ring-violet-100', bg: 'bg-violet-50', text: 'text-violet-600' },
  slate: { ring: 'ring-gray-100', bg: 'bg-gray-100', text: 'text-gray-600' },
};

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
}

export const StatCard = ({ label, value, hint, icon: Icon, tone = 'slate' }: StatCardProps) => {
  const t = tones[tone];
  return (
    <div className="bg-white rounded-xl border border-gray-200/80 shadow-card p-5">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
          {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1', t.bg, t.ring)}>
          <Icon className={cn('h-5 w-5', t.text)} />
        </div>
      </div>
    </div>
  );
};
