'use client';

import type { TeacherJenjang } from '@/lib/validations';

export interface SearchContext {
  jenjang: TeacherJenjang;
  subjectId: string;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  excludeTeacherIds?: string[];
}

const STORAGE_KEY = 'eduvia.searchContext';

export function getSearchContext(): SearchContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SearchContext;
    if (
      !parsed ||
      !parsed.jenjang ||
      !parsed.subjectId ||
      typeof parsed.latitude !== 'number' ||
      typeof parsed.longitude !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setSearchContext(context: SearchContext): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(context));
  } catch {
    // ignore storage errors
  }
}

export function updateSearchContext(
  patch: Partial<SearchContext>,
): SearchContext | null {
  const current = getSearchContext();
  if (!current) return null;
  const next = { ...current, ...patch };
  setSearchContext(next);
  return next;
}

export function clearSearchContext(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function hasSearchContext(): boolean {
  return getSearchContext() !== null;
}