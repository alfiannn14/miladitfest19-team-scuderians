'use client';

import { useRef, useState } from 'react';
import { validateFile } from '@/lib/validations';

interface FileItem {
  file: File;
  preview: string;
}

interface FileUploadProps {
  label?: string;
  accept: string;
  multiple?: boolean;
  maxFiles?: number;
  required?: boolean;
  value: FileItem[];
  onChange: (files: FileItem[]) => void;
  error?: string;
}

export function FileUpload({
  label,
  accept,
  multiple = false,
  maxFiles,
  required = false,
  value,
  onChange,
  error,
}: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    handleFiles(files);
    e.target.value = '';
  };

  const handleFiles = (files: File[]) => {
    let next: FileItem[] = [...value];
    for (const file of files) {
      const validation = validateFile(file);
      if (!validation.valid) {
        alert(validation.error);
        continue;
      }
      if (multiple) {
        if (maxFiles && next.length >= maxFiles) break;
        next = [...next, { file, preview: URL.createObjectURL(file) }];
      } else {
        next = [{ file, preview: URL.createObjectURL(file) }];
      }
    }
    onChange(next);
  };

  const removeFile = (index: number) => {
    const next = [...value];
    URL.revokeObjectURL(next[index].preview);
    next.splice(index, 1);
    onChange(next);
  };

  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-ink mb-1">
          {label}
          {required && <span className="text-critical-strong"> *</span>}
        </label>
      )}
      <div
        onClick={openFilePicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFilePicker();
          }
        }}
        role="button"
        tabIndex={0}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragOver(false);
        }}
        onDrop={handleDrop}
        className={`cursor-pointer rounded-lg border-2 border-dashed p-4 transition-colors ${
          dragOver ? 'border-primary bg-primary-soft' : 'border-hairline-soft'
        }`}
      >
      <div className="flex flex-col items-center justify-center text-center">
        {dragOver ? (
          <p className="text-sm text-primary font-medium">Lepas file di sini</p>
        ) : (
          <>
            <svg
              className="w-8 h-8 text-stone-400 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              ></path>
            </svg>
            <p className="text-sm text-stone-600">
              Klik untuk memilih file{multiple ? ' (bisa beberapa)' : ''}
            </p>
            <p className="text-xs text-stone-400 mt-1">
              PDF atau JPG, maksimal 5 MB
            </p>
          </>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        className="hidden"
      />

      {value.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-slate-600">
            File terpilih ({value.length}/{multiple ? maxFiles ?? '∞' : 1})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {value.map((item, index) => {
              const isPdf = item.file.type === 'application/pdf';
              return (
                <div
                  key={index}
                  className="flex items-center gap-2 rounded-lg border border-hairline-soft bg-surface-soft p-2"
                >
                  {isPdf ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-critical-strong/10 text-[10px] font-bold text-critical-strong">
                      PDF
                    </span>
                  ) : (
                    <img
                      src={item.preview}
                      alt={item.file.name}
                      className="h-8 w-8 rounded object-cover"
                      decoding="async"
                    />
                  )}
                  <span className="text-xs text-ink line-clamp-1 flex-1">
                    {item.file.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(index);
                    }}
                    className="p-1 text-critical-strong hover:bg-critical-strong/10 rounded"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {required && value.length === 0 && error && (
        <p className="text-xs text-critical-strong mt-1">{error}</p>
      )}
      </div>
    </div>
  );
}
