interface CardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}

export function Card({ children, className, interactive = false }: CardProps) {
  return (
    <div
      className={`rounded-card border border-hairline-soft bg-surface shadow-elevation-1 ${
        interactive
          ? 'transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-stone hover:shadow-elevation-2'
          : ''
      } ${className ?? ''}`}
    >
      {children}
    </div>
  );
}