import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
}

export function Input({
  label,
  error,
  helper,
  className,
  id,
  ...props
}: InputProps) {
  const inputId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...props}
        aria-invalid={error ? true : undefined}
        className={`w-full rounded-input border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-stone transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:bg-surface-soft disabled:text-steel ${
          error
            ? 'border-critical-strong focus:ring-critical-strong'
            : 'border-hairline focus:border-primary focus:ring-primary'
        } ${className ?? ''}`}
      />
      {error && (
        <p className="text-xs font-medium text-critical">{error}</p>
      )}
      {helper && !error && (
        <p className="text-xs text-steel">{helper}</p>
      )}
    </div>
  );
}