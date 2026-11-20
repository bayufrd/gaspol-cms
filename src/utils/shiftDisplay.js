export function mapShiftsForDisplay(rawShifts = []) {
  if (!Array.isArray(rawShifts)) return [];

  const numericValues = Array.from(
    new Set(
      rawShifts
        .map((item) => Number(item?.shift_number ?? item))
        .filter((num) => Number.isFinite(num) && num > 0)
    )
  ).sort((a, b) => a - b);

  const displayMap = new Map();
  numericValues.forEach((num, idx) => {
    displayMap.set(num, idx + 1);
  });

  return rawShifts.map((item) => {
    const rawValue = item?.shift_number ?? item;
    if (rawValue === "Unshift") {
      return {
        rawValue: "Unshift",
        displayNumber: "Unshift",
        label: "Unshift",
      };
    }

    const numeric = Number(rawValue);
    const displayNumber =
      Number.isFinite(numeric) && numeric > 0
        ? displayMap.get(numeric) || numeric
        : rawValue;

    return {
      rawValue,
      displayNumber,
      label: `Shift ${displayNumber}`,
    };
  });
}

export function formatSelectedShiftDisplay(selectedShiftValue, rawShifts = []) {
  const mapped = mapShiftsForDisplay(rawShifts);

  if (
    selectedShiftValue === 0 ||
    selectedShiftValue === "0" ||
    selectedShiftValue === null ||
    selectedShiftValue === undefined
  ) {
    if (mapped.length === 0) return "Semua Shift";
    return `Semua Shift (${mapped.map((s) => s.displayNumber).join(", ")})`;
  }

  if (selectedShiftValue === "Unshift") {
    return "Unshift";
  }

  const found = mapped.find((s) => String(s.rawValue) === String(selectedShiftValue));
  return found ? found.label : `Shift ${selectedShiftValue}`;
}
