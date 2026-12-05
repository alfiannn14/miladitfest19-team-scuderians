'use client';

import { SessionProvider } from "@/lib/session";
import type { ReactNode } from 'react';

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>{children}</SessionProvider>
  );
}
