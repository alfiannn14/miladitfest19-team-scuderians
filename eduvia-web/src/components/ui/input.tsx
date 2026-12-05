import type { ReactNode } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
}

export function Input({
  label,
  error,
  helper,
  className,
  ...props
}: InputProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <input
        className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${
          error
            ? 'border-critical-strong focus:ring-critical-strong'
            : 'border-hairline focus:ring-primary'
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-critical-strong">{error}</p>
      )}
      {helper && !error && (
        <p className="text-xs text-stone-600">{helper}</p>
      )}
    </div>
  );
}
