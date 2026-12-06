export const AVAILABILITY_DAYS = [
  'SENIN',
  'SELASA',
  'RABU',
  'KAMIS',
  'JUMAT',
  'SABTU',
  'MINGGU',
] as const;

export type AvailabilityDay = (typeof AVAILABILITY_DAYS)[number];

export interface AvailabilityInput {
  day: AvailabilityDay;
  date?: string | null;
  startTime: string;
  endTime: string;
}

export interface ReplaceAvailabilitiesRequest {
  items: AvailabilityInput[];
}