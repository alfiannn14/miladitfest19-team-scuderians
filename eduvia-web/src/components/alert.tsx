type AlertType = 'success' | 'warning' | 'error' | 'info';

interface AlertProps {
  type?: AlertType;
  message: string;
  title?: string;
  className?: string;
}

const styles: Record<AlertType, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-attention',
  error: 'bg-critical-bg text-critical',
  info: 'bg-surface-soft text-steel',
};

export function Alert({
  type = 'info',
  message,
  title,
  className,
}: AlertProps) {
  return (
    <div
      role={type === 'error' ? 'alert' : undefined}
      className={`rounded-lg px-4 py-3 text-sm ${styles[type]} ${className ?? ''}`}
    >
      {title && <p className="font-semibold">{title}</p>}
      <p>{message}</p>
    </div>
  );
}