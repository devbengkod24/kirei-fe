import { describe, expect, it } from "vitest";
import {
  classMetaFromIso,
  deriveClassTimeStatus,
  deriveSessionNumber,
  resolveClassCardMeta,
} from "./scheduleMeta";

describe("scheduleMeta", () => {
  it("derives Pagi status and sessions 1, 2, 3 across daytime WIB hours", () => {
    expect(deriveClassTimeStatus("07:00")).toBe("Pagi");
    expect(deriveClassTimeStatus("15:30")).toBe("Pagi");
    expect(deriveClassTimeStatus("17:59")).toBe("Pagi");

    expect(deriveSessionNumber("07:00")).toBe(1);
    expect(deriveSessionNumber("11:10")).toBe(1);
    expect(deriveSessionNumber("12:30")).toBe(2);
    expect(deriveSessionNumber("14:10")).toBe(2);
    expect(deriveSessionNumber("15:30")).toBe(3);
    expect(deriveSessionNumber("17:10")).toBe(3);
  });

  it("derives Malam status and sessions 1, 2, 3 for evening WIB hours", () => {
    expect(deriveClassTimeStatus("18:00")).toBe("Malam");
    expect(deriveClassTimeStatus("18:30")).toBe("Malam");
    expect(deriveClassTimeStatus("20:10")).toBe("Malam");

    expect(deriveSessionNumber("18:30")).toBe(1);
    expect(deriveSessionNumber("19:20")).toBe(2);
    expect(deriveSessionNumber("20:10")).toBe(3);
  });

  it("prefers explicit overrides and falls back cleanly when courseCode or classGroup is missing", () => {
    const resolved = resolveClassCardMeta({
      startTimeWib: "18:30",
      courseName: "  Rekayasa Perangkat Lunak  ",
      courseCode: "A11.54601",
      classGroup: "A11.4508",
      sessionNumber: 2,
      classTimeStatus: "Pagi",
    });
    expect(resolved).toEqual({
      courseCode: "A11.54601",
      courseName: "Rekayasa Perangkat Lunak",
      classGroup: "A11.4508",
      sessionNumber: 2,
      classTimeStatus: "Pagi",
    });

    expect(
      resolveClassCardMeta({
        startTimeWib: "09:30",
        courseName: "Kecerdasan Buatan",
      }),
    ).toEqual({
      courseCode: "-",
      courseName: "Kecerdasan Buatan",
      classGroup: "-",
      sessionNumber: 1,
      classTimeStatus: "Pagi",
    });
  });

  it("converts UTC ISO timestamps to WIB before deriving session and shift status", () => {
    // 18:30 WIB = 11:30 UTC
    expect(
      classMetaFromIso("2026-11-26T11:30:00.000Z", {
        courseCode: "A11.54601",
        courseName: "Rekayasa Perangkat Lunak",
        classGroup: "A11.4508",
      }),
    ).toEqual({
      courseCode: "A11.54601",
      courseName: "Rekayasa Perangkat Lunak",
      classGroup: "A11.4508",
      sessionNumber: 1,
      classTimeStatus: "Malam",
    });
  });
});
