'use client';

import { useState } from 'react';
import { RegisterPencari } from './RegisterPencari';
import { RegisterPengajar } from './RegisterPengajar';

type Role = 'PENCARI' | 'PENGAJAR';

interface RegisterFormProps {
  onSuccess: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const [role, setRole] = useState<Role>('PENCARI');

  return (
    <div className="max-w-md mx-auto">
      <div className="flex items-center gap-2 rounded-lg border border-hairline p-1 mb-6">
        <button
          onClick={() => setRole('PENCARI')}
          className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
            role === 'PENCARI'
              ? 'bg-primary text-on-primary'
              : 'text-ink-deep hover:bg-surface-soft'
          }`}
        >
          Orang Tua / Wali (Pencari)
        </button>
        <button
          onClick={() => setRole('PENGAJAR')}
          className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
            role === 'PENGAJAR'
              ? 'bg-primary text-on-primary'
              : 'text-ink-deep hover:bg-surface-soft'
          }`}
        >
          Tutor (Pengajar)
        </button>
      </div>

      {role === 'PENCARI' ? (
        <RegisterPencari onSuccess={onSuccess} />
      ) : (
        <RegisterPengajar onSuccess={onSuccess} />
      )}
    </div>
  );
}
