import { toWibTimeKey } from "@/lib/date";
import type { ClassSessionNumber, ClassTimeStatus } from "@/types/schedule";

export interface ClassCardMeta {
  courseCode: string;
  courseName: string;
  classGroup: string;
  sessionNumber: ClassSessionNumber;
  classTimeStatus: ClassTimeStatus;
}

export interface ClassCardMetaInput {
  startTimeWib: string;
  courseName: string;
  courseCode?: string | null;
  classGroup?: string | null;
  sessionNumber?: ClassSessionNumber | null;
  classTimeStatus?: ClassTimeStatus | null;
}

function parseMinutesWib(timeWib: string): number {
  const match = /^(\d{1,2})[:.](\d{2})/.exec(timeWib.trim());
  if (!match) return 7 * 60;
  return Number(match[1]) * 60 + Number(match[2]);
}

function normalizeOptional(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Evening ("Malam") classes start at 18:00 WIB or later; earlier classes are "Pagi". */
export function deriveClassTimeStatus(startTimeWib: string): ClassTimeStatus {
  return parseMinutesWib(startTimeWib) >= 18 * 60 ? "Malam" : "Pagi";
}

/**
 * Derives session number (1, 2, or 3) from a WIB start time ("HH:mm"):
 * - Daytime (< 18:00): < 12:00 -> 1, < 15:00 -> 2, < 18:00 -> 3.
 * - Evening (>= 18:00): < 19:20 -> 1, < 20:10 -> 2, >= 20:10 -> 3.
 */
export function deriveSessionNumber(startTimeWib: string): ClassSessionNumber {
  const minutes = parseMinutesWib(startTimeWib);
  if (minutes < 12 * 60) return 1;
  if (minutes < 15 * 60) return 2;
  if (minutes < 18 * 60) return 3;
  if (minutes < 19 * 60 + 20) return 1;
  if (minutes < 20 * 60 + 10) return 2;
  return 3;
}

/** Normalizes display fields for hourly class schedule cards with explicit API/schedule overrides. */
export function resolveClassCardMeta(input: ClassCardMetaInput): ClassCardMeta {
  return {
    courseCode: normalizeOptional(input.courseCode) ?? "-",
    courseName: normalizeOptional(input.courseName) ?? "Jadwal Kuliah",
    classGroup: normalizeOptional(input.classGroup) ?? "-",
    sessionNumber: input.sessionNumber ?? deriveSessionNumber(input.startTimeWib),
    classTimeStatus: input.classTimeStatus ?? deriveClassTimeStatus(input.startTimeWib),
  };
}

/** Extracts clean course title when only a prefixed label like "jadwal kuliah ..." is present. */
export function lectureCourseName(input: { courseName?: string | null; label?: string | null }): string {
  const fromCourse = normalizeOptional(input.courseName);
  if (fromCourse) return fromCourse;
  const fromLabel = normalizeOptional(input.label?.replace(/^jadwal kuliah\s+/i, ""));
  return fromLabel ?? "Jadwal Kuliah";
}

/** Convenience wrapper when the start timestamp is an ISO 8601 UTC string. */
export function classMetaFromIso(
  startsAtIso: string,
  input: Omit<ClassCardMetaInput, "startTimeWib">,
): ClassCardMeta {
  return resolveClassCardMeta({
    ...input,
    startTimeWib: toWibTimeKey(startsAtIso),
  });
}
