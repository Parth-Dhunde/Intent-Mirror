import { describe, expect, it } from "vitest";
import { buildHighlightRanges, segmentText } from "./highlight";

describe("buildHighlightRanges", () => {
  it("finds a quoted phrase and returns original-text offsets", () => {
    const text = "Fine. Do whatever you want.";
    const ranges = buildHighlightRanges(text, ["Do whatever you want."]);

    expect(ranges).toHaveLength(1);
    expect(text.slice(ranges[0].start, ranges[0].end)).toBe(
      "Do whatever you want.",
    );
  });

  it("matches evidence even when whitespace differs", () => {
    const text = "Fine.   Do whatever you want.";
    const ranges = buildHighlightRanges(text, ["Fine. Do whatever"]);

    expect(ranges).toHaveLength(1);
    expect(text.slice(ranges[0].start, ranges[0].end)).toBe(
      "Fine.   Do whatever",
    );
  });

  it("merges overlapping evidence", () => {
    const text = "I am fine with whatever you choose.";
    const ranges = buildHighlightRanges(text, [
      "I am fine",
      "fine with whatever",
    ]);

    expect(ranges).toHaveLength(1);
    expect(text.slice(ranges[0].start, ranges[0].end)).toBe(
      "I am fine with whatever",
    );
  });

  it("ignores missing and very short quotes", () => {
    expect(buildHighlightRanges("Hello there.", ["x", "not present"])).toEqual(
      [],
    );
  });

  it("reconstructs the full text from segments", () => {
    const text = "Fine. Do whatever you want.";
    const ranges = buildHighlightRanges(text, ["Fine.", "whatever"]);
    const segments = segmentText(text, ranges);

    expect(segments.map((segment) => segment.text).join("")).toBe(text);
    expect(segments.some((segment) => segment.highlighted)).toBe(true);
  });
});
