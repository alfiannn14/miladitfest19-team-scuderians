import { Suspense } from 'react';
import { SearchContextGuard } from '@/components/guards';
import { PesanForm } from './pesan-form';

export default function PesanPage() {
  return (
    <SearchContextGuard>
      <Suspense
        fallback={
          <main className="max-w-2xl mx-auto px-4 py-10 text-sm text-ink-soft">
            Memuat formulir pemesanan...
          </main>
        }
      >
        <PesanForm />
      </Suspense>
    </SearchContextGuard>
  );
}