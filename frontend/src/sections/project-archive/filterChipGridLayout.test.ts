import { describe, expect, it } from "vitest";
import {
  getMobileFilterChipColumnCount,
  getMobileFilterChipRowCount,
} from "./filterChipGridLayout";

describe("filterChipGridLayout", () => {
  it("uses one row for a short list and three rows for larger lists", () => {
    expect(getMobileFilterChipRowCount(1)).toBe(1);
    expect(getMobileFilterChipRowCount(3)).toBe(1);
    expect(getMobileFilterChipRowCount(4)).toBe(2);
    expect(getMobileFilterChipRowCount(8)).toBe(2);
    expect(getMobileFilterChipRowCount(9)).toBe(3);
    expect(getMobileFilterChipRowCount(15)).toBe(3);
    expect(getMobileFilterChipRowCount(35)).toBe(3);
  });

  it("fills columns from the row count so leftover chips stay in the last columns", () => {
    expect(getMobileFilterChipColumnCount(15, 3)).toBe(5);
    expect(getMobileFilterChipColumnCount(35, 3)).toBe(12);
    expect(getMobileFilterChipColumnCount(0, 3)).toBe(1);
  });
});
