"use client";

import * as React from "react";

type SkeletonVariant =
  | "text"
  | "text-sm"
  | "circle"
  | "circle-sm"
  | "rect"
  | "pill"
  | "round";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Bentuk skeleton sesuai komponen target */
  variant?: SkeletonVariant;
  /** Jika true, tampilkan skeleton. Jika false, render children sebenarnya. */
  loading?: boolean;
  /** Anak yang dirender ketika loading=false */
  children?: React.ReactNode;
  /** Lebah ekstra (opsional) */
  className?: string;
  style?: React.CSSProperties;
}

export function Skeleton({
  variant = "text",
  loading = true,
  children,
  className,
  style,
  ...props
}: SkeletonProps) {
  if (!loading) {
    return <>{children}</>;
  }

  const base = "skeleton";
  const variantMap: Record<SkeletonVariant, string> = {
    text: "skeleton-text",
    "text-sm": "skeleton-text-sm",
    circle: "skeleton-circle",
    "circle-sm": "skeleton-circle-sm",
    rect: "skeleton-rect",
    pill: "skeleton-pill",
    round: "skeleton-round",
  };

  return (
    <div
      className={[base, variantMap[variant], className].filter(Boolean).join(" ")}
      style={style}
      {...props}
      aria-hidden="true"
    />
  );
}

export default Skeleton;
