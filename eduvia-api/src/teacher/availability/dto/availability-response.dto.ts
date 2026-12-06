import type { AvailabilityDay } from './replace-availabilities-request.dto.js';

export interface AvailabilityItem {
  day: AvailabilityDay;
  date: string | null;
  startTime: string;
  endTime: string;
}

export interface AvailabilityListResponse {
  data: AvailabilityItem[];
}