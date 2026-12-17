import { AlertOctagon, AlertTriangle, Award, CheckCircle2 } from 'lucide-react';
import type { StandingLevel } from '../lib/predictor';

interface StandingStatusProps {
  standing: StandingLevel;
  label: string;
  compact?: boolean;
}

export function StandingStatus({ standing, label, compact = false }: StandingStatusProps) {
  const config: Record<
    StandingLevel,
    { colorClass: string; Icon: typeof Award }
  > = {
    honors: {
      colorClass: 'text-sky-700',
      Icon: Award,
    },
    nominal: {
      colorClass: 'text-emerald-700',
      Icon: CheckCircle2,
    },
    watch: {
      colorClass: 'text-amber-700',
      Icon: AlertTriangle,
    },
    'at-risk': {
      colorClass: 'text-rose-700',
      Icon: AlertOctagon,
    },
  };

  const { colorClass, Icon } = config[standing];

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${colorClass} ${
        compact ? 'text-xs' : 'text-sm'
      }`}
    >
      <Icon className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
