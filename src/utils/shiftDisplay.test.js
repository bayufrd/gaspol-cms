import { mapShiftsForDisplay, formatSelectedShiftDisplay } from "./shiftDisplay";

describe("shiftDisplay helpers", () => {
  test("maps continuous DB shift numbers like 61, 62, 63 to 1, 2, 3 while keeping rawValue", () => {
    const mapped = mapShiftsForDisplay([
      { shift_number: 61 },
      { shift_number: 62 },
      { shift_number: 63 },
    ]);

    expect(mapped).toEqual([
      { rawValue: 61, displayNumber: 1, label: "Shift 1" },
      { rawValue: 62, displayNumber: 2, label: "Shift 2" },
      { rawValue: 63, displayNumber: 3, label: "Shift 3" },
    ]);
  });

  test("preserves Unshift alongside numeric shifts", () => {
    const mapped = mapShiftsForDisplay([
      { shift_number: "Unshift" },
      { shift_number: 61 },
    ]);

    expect(mapped).toEqual([
      { rawValue: "Unshift", displayNumber: "Unshift", label: "Unshift" },
      { rawValue: 61, displayNumber: 1, label: "Shift 1" },
    ]);
  });

  test("formats selected shift display text for Semua Shift and specific shift", () => {
    const raw = [{ shift_number: 61 }, { shift_number: 62 }];
    expect(formatSelectedShiftDisplay(0, raw)).toBe("Semua Shift (1, 2)");
    expect(formatSelectedShiftDisplay(62, raw)).toBe("Shift 2");
    expect(formatSelectedShiftDisplay(0, [])).toBe("Semua Shift");
  });
});
