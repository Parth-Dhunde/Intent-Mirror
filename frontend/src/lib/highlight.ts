export interface HighlightRange {
  start: number;
  end: number;
}

interface NormalizedText {
  value: string;
  originalIndex: number[];
}

function normalize(text: string): NormalizedText {
  const characters: string[] = [];
  const originalIndex: number[] = [];
  let previousWhitespace = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (/\s/.test(character)) {
      if (previousWhitespace) continue;
      characters.push(" ");
      originalIndex.push(index);
      previousWhitespace = true;
    } else {
      characters.push(character.toLowerCase());
      originalIndex.push(index);
      previousWhitespace = false;
    }
  }

  return { value: characters.join(""), originalIndex };
}

export function buildHighlightRanges(
  text: string,
  quotes: string[],
): HighlightRange[] {
  if (!text || !quotes.length) return [];

  const normalizedText = normalize(text);
  const normalizedQuotes = Array.from(
    new Set(
      quotes
        .map((quote) => normalize(quote).value.trim())
        .filter((quote) => quote.length >= 3),
    ),
  );

  const candidates: HighlightRange[] = [];
  for (const quote of normalizedQuotes) {
    let offset = 0;
    while (offset < normalizedText.value.length) {
      const index = normalizedText.value.indexOf(quote, offset);
      if (index === -1) break;
      const start = normalizedText.originalIndex[index];
      const end =
        normalizedText.originalIndex[index + quote.length - 1] + 1;
      if (end > start) candidates.push({ start, end });
      offset = index + quote.length;
    }
  }

  candidates.sort((left, right) => left.start - right.start || right.end - left.end);

  const merged: HighlightRange[] = [];
  for (const candidate of candidates) {
    const previous = merged[merged.length - 1];
    if (!previous) {
      merged.push(candidate);
      continue;
    }
    if (candidate.start <= previous.end) {
      previous.end = Math.max(previous.end, candidate.end);
    } else {
      merged.push(candidate);
    }
  }

  return merged;
}

export interface TextSegment {
  text: string;
  highlighted: boolean;
}

export function segmentText(
  text: string,
  ranges: HighlightRange[],
): TextSegment[] {
  if (!ranges.length) return [{ text, highlighted: false }];

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start > cursor) {
      segments.push({ text: text.slice(cursor, range.start), highlighted: false });
    }
    segments.push({
      text: text.slice(range.start, range.end),
      highlighted: true,
    });
    cursor = range.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }
  return segments;
}
