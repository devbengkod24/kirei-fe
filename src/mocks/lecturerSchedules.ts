import { sksRangeToTimes } from "@/config/sks";
import { deriveClassTimeStatus, deriveSessionNumber } from "@/shared/room-grid/scheduleMeta";
import type { LecturerSchedule, LecturerScheduleEntry } from "@/types/schedule";

// Dummy numbers in the same range as the staff mocks.
const LECTURER_PHONES: Record<string, string> = {
  "Dr. Rina Sari, M.Kom.": "081234500101",
  "Ir. Budi Santoso, M.T.": "081234500102",
  "Dr. Maria Lestari, M.Kom.": "081234500103",
  "Prof. Dr. Aris Marjuni, M.Kom.": "081234500104",
  "Dr. Hendra Gunawan, S.Kom.": "081234500105",
};

function entry(
  day: LecturerScheduleEntry["day"],
  sksSlot: number,
  sksCount: number,
  roomCode: string,
  courseCode: string,
  courseName: string,
  lecturerName: string,
  classGroup: string,
): LecturerScheduleEntry {
  const range = sksRangeToTimes(sksSlot, sksCount) ?? { startTime: "07:00", endTime: "07:50" };
  return {
    day,
    sksSlot,
    sksCount,
    ...range,
    roomCode,
    courseCode,
    courseName,
    lecturerName,
    lecturerPhone: LECTURER_PHONES[lecturerName],
    classGroup,
    sessionNumber: deriveSessionNumber(range.startTime),
    classTimeStatus: deriveClassTimeStatus(range.startTime),
    // Udinus course codes start with the program code; A11 is Teknik Informatika S1.
    studyProgram: courseCode.startsWith("A11.") ? "Teknik Informatika - S1" : undefined,
  };
}

// One schedule per faculty, kept in server memory so an upload shows up in the reservation form
// until the dev server restarts. The sample covers the odd semester of 2026/2027.
const schedules = new Map<string, LecturerSchedule>([
  [
    "fik",
    {
      fakultasId: "fik",
      semester: { startDate: "2026-09-01", endDate: "2027-01-31" },
      uploadedAt: "2026-08-25T03:00:00.000Z",
      // Dummy schedule ids, numbered in list order.
      entries: [
        entry(1, 1, 3, "H.5.3", "A11.54301", "Basis Data", "Dr. Rina Sari, M.Kom.", "A11.4301"),
        entry(2, 7, 3, "H.5.4", "A11.54302", "Jaringan Komputer", "Ir. Budi Santoso, M.T.", "A11.4302"),
        entry(3, 7, 3, "H.5.4", "A11.54303", "Pemrograman Web", "Dr. Maria Lestari, M.Kom.", "A11.4303"),
        entry(4, 1, 2, "H.5.1", "A11.54502", "Proyek Aplikasi Mobile", "Dr. Rina Sari, M.Kom.", "A11.4502"),
        entry(4, 3, 2, "H.5.2", "A11.54304", "Pemrograman Sisi Klien", "Dr. Maria Lestari, M.Kom.", "A11.4304"),
        entry(4, 4, 3, "H.5.5", "A11.54501", "Kecerdasan Buatan", "Prof. Dr. Aris Marjuni, M.Kom.", "A11.4501"),
        entry(4, 7, 3, "H.5.2", "A11.54305", "Sistem Operasi", "Ir. Budi Santoso, M.T.", "A11.4305"),
        entry(4, 10, 2, "H.5.5", "A11.54701", "Desain Konten Digital", "Dr. Hendra Gunawan, S.Kom.", "A11.4701"),
        entry(4, 13, 2, "H.5.1", "A11.54601", "Rekayasa Perangkat Lunak", "Dr. Rina Sari, M.Kom.", "A11.4508"),
        entry(5, 1, 3, "H.7.1", "A11.54101", "Algoritma dan Pemrograman", "Dr. Hendra Gunawan, S.Kom.", "A11.4101"),
      ].map((item, index) => ({ ...item, scheduleId: `JDW-${String(index + 1).padStart(4, "0")}` })),
    },
  ],
]);

export function getMockLecturerSchedules(): LecturerSchedule[] {
  return [...schedules.values()];
}

export function getMockLecturerSchedule(fakultasId: string): LecturerSchedule | null {
  return schedules.get(fakultasId) ?? null;
}

/** Replaces the faculty's schedule, as a new upload does. */
export function setMockLecturerSchedule(schedule: LecturerSchedule) {
  schedules.set(schedule.fakultasId, schedule);
}
