// TODO: match this shape to the Laravel OpenAPI spec once the Siadin schedule endpoint exists.

export type ClassSessionNumber = 1 | 2 | 3;
export type ClassTimeStatus = "Pagi" | "Malam";

/** A class meeting taken from Siadin (academic system). Read-only in KIREI; it blocks the room like a reservation does. */
export interface ClassSchedule {
  id: string;
  /** Room code, e.g. "H.5.1" */
  unitName: string;
  /** ISO 8601 (UTC) */
  startsAt: string;
  /** ISO 8601 (UTC) */
  endsAt: string;
  /** Course code, e.g. "A11.54301". */
  courseCode?: string;
  courseName: string;
  lecturerName: string;
  /** Class group / cohort label, e.g. "A11.4301". */
  classGroup?: string;
  /** Session number within the daytime/evening block (1, 2, or 3). */
  sessionNumber?: ClassSessionNumber;
  /** Morning/daytime ("Pagi") or evening ("Malam") class shift. */
  classTimeStatus?: ClassTimeStatus;
  /** 1-based starting SKS slot number. */
  sksSlot?: number;
  /** Number of consecutive SKS slots occupied. */
  sksCount?: number;
}

/** ISO weekday: 1 is Senin, 7 is Minggu. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** One weekly lecture from the schedule CSV an admin gedung uploads. */
export interface LecturerScheduleEntry {
  /** The schedule's own id from the academic system; not the class code. */
  scheduleId?: string;
  day: Weekday;
  /** 1-based starting SKS slot (50 minutes/SKS starting at 07:00 WIB). */
  sksSlot: number;
  /** Number of consecutive SKS slots occupied. */
  sksCount: number;
  /** WIB wall-clock "HH:mm" derived from sksSlot and sksCount. */
  startTime: string;
  endTime: string;
  /** Room code, e.g. "H.5.1" */
  roomCode: string;
  /** Course code, e.g. "A11.54301". */
  courseCode?: string;
  courseName: string;
  lecturerName: string;
  /** Class group / cohort label, e.g. "A11.4301". */
  classGroup: string;
  sessionNumber?: ClassSessionNumber;
  classTimeStatus?: ClassTimeStatus;
  /** Study program offering the class, e.g. "Teknik Informatika - S1". */
  studyProgram?: string;
  /** Lecturer's national id (NIDN), when the uploaded schedule carries it. */
  lecturerId?: string;
  /** Lecturer's phone number, e.g. "081234500101". */
  lecturerPhone?: string;
}

/** A faculty's weekly lecture schedule. Every entry blocks its room each week of the semester. */
export interface LecturerSchedule {
  fakultasId: string;
  /** "YYYY-MM-DD" in WIB, both days included */
  semester: { startDate: string; endDate: string };
  entries: LecturerScheduleEntry[];
  /** ISO 8601 (UTC) */
  uploadedAt: string;
}
