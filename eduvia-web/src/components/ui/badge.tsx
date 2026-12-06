type BadgeVariant =
  | 'success'
  | 'attention'
  | 'warning'
  | 'critical'
  | 'neutral'
  | 'accent';

interface BadgeProps {
  label: string;
  className?: string;
  variant?: BadgeVariant;
}

const variants: Record<BadgeVariant, string> = {
  success: 'bg-success-bg text-success',
  attention: 'bg-attention-bg text-attention',
  warning: 'bg-warning-bg text-attention',
  critical: 'bg-critical-bg text-critical',
  neutral: 'bg-surface-soft text-steel',
  accent: 'bg-accent-soft text-accent',
};

export function Badge({
  label,
  className,
  variant = 'neutral',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        variants[variant] ?? variants.neutral
      } ${className ?? ''}`}
    >
      {label}
    </span>
  );
}