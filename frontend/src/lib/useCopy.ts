import { useCallback, useEffect, useRef, useState } from "react";

async function writeToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

export function useCopy(resetAfterMs = 1800) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timeout = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timeout.current) window.clearTimeout(timeout.current);
    },
    [],
  );

  const copy = useCallback(
    async (text: string, id: string) => {
      try {
        await writeToClipboard(text);
        setCopiedId(id);
        if (timeout.current) window.clearTimeout(timeout.current);
        timeout.current = window.setTimeout(() => setCopiedId(null), resetAfterMs);
      } catch {
        setCopiedId(null);
      }
    },
    [resetAfterMs],
  );

  return { copiedId, copy };
}
