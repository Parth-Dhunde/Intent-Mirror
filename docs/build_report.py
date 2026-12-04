"""Build a print-friendly HTML report from PROJECT_REPORT.md.

Usage: python docs/build_report.py
"""

from __future__ import annotations

import re
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "PROJECT_REPORT.md"
OUTPUT = ROOT / "PROJECT_REPORT.html"

CSS = """
:root {
  --canvas: #f4f1ea;
  --surface: #fffdf9;
  --ink: #17151d;
  --ink-soft: #3b3743;
  --muted: #68626f;
  --line: #ded8cd;
  --line-strong: #cbc4b8;
  --accent: #5446d6;
  --accent-strong: #3f32b4;
  --accent-soft: #ece9ff;
  --mint: #166b50;
  --mint-soft: #e2f4eb;
  --amber: #8a5200;
  --amber-soft: #fbeed6;
  --danger: #a92018;
  --danger-soft: #fbe7e4;
}

* { box-sizing: border-box; }

@page {
  size: A4;
  margin: 16mm 15mm 18mm;
}

html { -webkit-text-size-adjust: 100%; }

body {
  margin: 0;
  background: var(--surface);
  color: var(--ink);
  font-family: "Segoe UI", "Inter", Arial, sans-serif;
  font-size: 10.5pt;
  line-height: 1.62;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.page {
  max-width: 190mm;
  margin: 0 auto;
  padding: 12mm 6mm 18mm;
}

h1, h2, h3, h4 {
  font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  color: var(--ink);
  line-height: 1.22;
  page-break-after: avoid;
}

h1 {
  font-size: 22pt;
  margin: 0 0 8mm;
  padding-bottom: 3mm;
  border-bottom: 2px solid var(--accent);
  page-break-before: always;
}

h2 {
  font-size: 15pt;
  margin: 9mm 0 3mm;
}

h3 {
  font-size: 12.5pt;
  margin: 7mm 0 2.5mm;
}

h4 {
  font-size: 11pt;
  margin: 5mm 0 2mm;
}

p { margin: 0 0 3.2mm; orphans: 3; widows: 3; }

ul, ol { margin: 0 0 3.5mm; padding-left: 6mm; }
li { margin-bottom: 1.2mm; }

strong { color: var(--ink); }

a { color: var(--accent-strong); text-decoration: none; }

blockquote {
  margin: 4mm 0;
  padding: 3mm 4mm;
  border-left: 3px solid var(--accent);
  background: var(--accent-soft);
  color: var(--ink-soft);
  page-break-inside: avoid;
}

blockquote p:last-child { margin-bottom: 0; }

code {
  font-family: "Cascadia Code", Consolas, "Courier New", monospace;
  font-size: 9pt;
  background: #f0ece3;
  border: 1px solid var(--line);
  border-radius: 3px;
  padding: 0.4mm 1.2mm;
}

pre {
  background: #f8f5ee;
  border: 1px solid var(--line);
  border-left: 3px solid var(--accent);
  border-radius: 5px;
  padding: 3mm 4mm;
  overflow-x: auto;
  page-break-inside: avoid;
  line-height: 1.45;
}

pre code {
  background: none;
  border: none;
  padding: 0;
  font-size: 8.5pt;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin: 4mm 0 5mm;
  font-size: 9pt;
  page-break-inside: avoid;
}

th, td {
  border: 1px solid var(--line);
  padding: 2mm 2.4mm;
  text-align: left;
  vertical-align: top;
}

th {
  background: var(--accent-soft);
  color: var(--ink);
  font-weight: 600;
}

tr:nth-child(even) td { background: #fbf9f4; }

img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 4mm auto 2mm;
  border: 1px solid var(--line);
  border-radius: 5px;
  page-break-inside: avoid;
}

hr {
  border: none;
  border-top: 1px solid var(--line);
  margin: 6mm 0;
}

.page-break {
  page-break-after: always;
  break-after: page;
  height: 0;
}

.muted { color: var(--muted); }

.caption {
  text-align: center;
  font-size: 9pt;
  color: var(--muted);
  margin: -1mm 0 5mm;
}

/* Cover page */
.cover {
  min-height: 245mm;
  padding: 12mm 8mm 8mm;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  page-break-after: always;
  break-after: page;
  background:
    radial-gradient(900px 420px at 8% -10%, rgba(84, 70, 214, 0.12), transparent 62%),
    radial-gradient(760px 380px at 100% 4%, rgba(196, 144, 74, 0.10), transparent 60%);
}

.cover-kicker {
  margin: 8mm 0 4mm;
  font-size: 10pt;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--accent-strong);
  font-weight: 700;
}

.cover-title {
  font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  font-size: 46pt;
  line-height: 1;
  margin: 0 0 5mm;
  padding: 0;
  border: none;
  page-break-before: avoid;
  color: var(--ink);
}

.cover-subtitle {
  font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  font-size: 19pt;
  line-height: 1.3;
  margin: 0 0 8mm;
  color: var(--ink-soft);
}

.cover-note {
  max-width: 150mm;
  font-size: 10.5pt;
  color: var(--muted);
  margin-bottom: 8mm;
}

.cover-rule {
  width: 42mm;
  height: 4px;
  background: var(--accent);
  margin: 2mm 0 8mm;
}

.cover-label {
  font-size: 9.5pt;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 2mm;
}

.cover-degree {
  font-weight: 600;
  font-size: 11pt;
  margin-bottom: 12mm;
}

.cover-table {
  border: none;
  width: auto;
  font-size: 10pt;
  margin-top: auto;
}

.cover-table th,
.cover-table td {
  border: none;
  background: none !important;
  padding: 1.2mm 8mm 1.2mm 0;
}

.cover-table th {
  color: var(--muted);
  font-weight: 600;
  white-space: nowrap;
}

.signature-table {
  border: none;
  width: 100%;
  margin-top: 14mm;
}

.signature-table td {
  border: none;
  background: none !important;
  width: 50%;
  padding: 3mm 6mm;
  color: var(--ink-soft);
  font-size: 9.5pt;
}

.seal-box {
  width: 45mm;
  height: 25mm;
  border: 1px dashed var(--line-strong);
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9pt;
  margin-top: 4mm;
}

@media print {
  body { font-size: 10pt; }
  .page { max-width: none; padding: 0; }
  .cover { min-height: 255mm; }
  a { color: var(--ink); }
}
"""


def main() -> None:
    source = SOURCE.read_text(encoding="utf-8")
    # The cover and every chapter already force a page break through CSS.
    # Remove the redundant explicit breaks so the PDF does not gain blank pages.
    source = source.replace(
        '</div>\n\n<div class="page-break"></div>\n\n## Certificate',
        '</div>\n\n## Certificate',
    )
    source = re.sub(
        r'<div class="page-break"></div>\n\n# ',
        '# ',
        source,
    )
    html_body = markdown.markdown(
        source,
        extensions=[
            "tables",
            "fenced_code",
            "sane_lists",
            "md_in_html",
            "attr_list",
            "toc",
        ],
        extension_configs={"toc": {"toc_depth": "2-3"}},
    )
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>IntentMirror — Project Report</title>
<style>{CSS}</style>
</head>
<body>
<main class="page">
{html_body}
</main>
</body>
</html>
"""
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
