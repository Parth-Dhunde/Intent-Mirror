"""Build an editable DOCX version of PROJECT_REPORT.md.

This is a deliberately small Markdown-to-Word converter for the report source.
It supports the constructs used in the report: headings, paragraphs, lists,
tables, fenced code, blockquotes, images, and a small set of raw HTML helpers.

Usage: python docs/build_docx.py
"""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "PROJECT_REPORT.md"
OUTPUT = ROOT / "PROJECT_REPORT.docx"

ACCENT = RGBColor(0x54, 0x46, 0xD6)
INK = RGBColor(0x17, 0x15, 0x1D)
INK_SOFT = RGBColor(0x3B, 0x37, 0x43)
MUTED = RGBColor(0x68, 0x62, 0x6F)


# ---------------------------------------------------------------------------
# Low-level helpers
# ---------------------------------------------------------------------------


def shade(element, fill: str) -> None:
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    element.append(shd)


def paragraph_shading(paragraph, fill: str) -> None:
    pPr = paragraph._p.get_or_add_pPr()
    shade(pPr, fill)


def paragraph_border(paragraph, color: str = "5446D6", size: int = 12) -> None:
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    left = OxmlElement("w:left")
    left.set(qn("w:val"), "single")
    left.set(qn("w:sz"), str(size))
    left.set(qn("w:space"), "8")
    left.set(qn("w:color"), color)
    pBdr.append(left)
    pPr.append(pBdr)


def set_cell_shading(cell, fill: str) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    shade(tcPr, fill)


def set_repeat_table_header(row) -> None:
    trPr = row._tr.get_or_add_trPr()
    tblHeader = OxmlElement("w:tblHeader")
    tblHeader.set(qn("w:val"), "true")
    trPr.append(tblHeader)


def set_row_cant_split(row) -> None:
    trPr = row._tr.get_or_add_trPr()
    cantSplit = OxmlElement("w:cantSplit")
    trPr.append(cantSplit)


def add_hyperlink(paragraph, text: str, url: str) -> None:
    part = paragraph.part
    r_id = part.relate_to(
        url,
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",
        is_external=True,
    )
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    run = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    color = OxmlElement("w:color")
    color.set(qn("w:val"), "3F32B4")
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    rPr.append(color)
    rPr.append(underline)
    run.append(rPr)
    t = OxmlElement("w:t")
    t.text = text
    t.set(qn("xml:space"), "preserve")
    run.append(t)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


INLINE_RE = re.compile(
    r"(\*\*.+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`|\[[^\]\n]+\]\([^)\n]+\))"
)


def add_inline(paragraph, text: str, base_bold: bool = False, base_italic: bool = False) -> None:
    """Add inline Markdown formatting to a paragraph."""
    pos = 0
    for match in INLINE_RE.finditer(text):
        if match.start() > pos:
            run = paragraph.add_run(text[pos : match.start()])
            run.bold = base_bold
            run.italic = base_italic
        token = match.group(0)
        if token.startswith("**") and token.endswith("**"):
            run = paragraph.add_run(token[2:-2])
            run.bold = True
            run.italic = base_italic
        elif token.startswith("*") and token.endswith("*"):
            run = paragraph.add_run(token[1:-1])
            run.italic = True
            run.bold = base_bold
        elif token.startswith("`") and token.endswith("`"):
            run = paragraph.add_run(token[1:-1])
            run.font.name = "Consolas"
            run.font.size = Pt(9)
            run.font.color.rgb = INK_SOFT
            run.bold = base_bold
        elif token.startswith("["):
            label, url = re.match(r"\[([^\]]+)\]\(([^)]+)\)", token).groups()
            add_hyperlink(paragraph, label, url)
        pos = match.end()
    if pos < len(text):
        run = paragraph.add_run(text[pos:])
        run.bold = base_bold
        run.italic = base_italic


def add_page_number_field(paragraph) -> None:
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_sep)
    run._r.append(text)
    run._r.append(fld_end)


def add_num_pages_field(paragraph) -> None:
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " NUMPAGES "
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_sep)
    run._r.append(text)
    run._r.append(fld_end)


# ---------------------------------------------------------------------------
# Document setup
# ---------------------------------------------------------------------------


def setup_styles(doc: Document) -> None:
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin = Cm(2.2)
    section.right_margin = Cm(2.2)
    section.header_distance = Cm(1.0)
    section.footer_distance = Cm(1.0)
    section.different_first_page_header_footer = True

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = INK
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.15

    h1 = doc.styles["Heading 1"]
    h1.font.name = "Georgia"
    h1.font.size = Pt(20)
    h1.font.bold = True
    h1.font.color.rgb = INK
    h1.paragraph_format.space_before = Pt(0)
    h1.paragraph_format.space_after = Pt(12)
    h1.paragraph_format.keep_with_next = True

    h2 = doc.styles["Heading 2"]
    h2.font.name = "Georgia"
    h2.font.size = Pt(14)
    h2.font.bold = True
    h2.font.color.rgb = ACCENT
    h2.paragraph_format.space_before = Pt(16)
    h2.paragraph_format.space_after = Pt(6)
    h2.paragraph_format.keep_with_next = True

    h3 = doc.styles["Heading 3"]
    h3.font.name = "Georgia"
    h3.font.size = Pt(12)
    h3.font.bold = True
    h3.font.color.rgb = INK
    h3.paragraph_format.space_before = Pt(12)
    h3.paragraph_format.space_after = Pt(4)
    h3.paragraph_format.keep_with_next = True

    h4 = doc.styles["Heading 4"]
    h4.font.name = "Calibri"
    h4.font.size = Pt(11)
    h4.font.bold = True
    h4.font.color.rgb = INK_SOFT
    h4.paragraph_format.space_before = Pt(8)
    h4.paragraph_format.space_after = Pt(2)
    h4.paragraph_format.keep_with_next = True

    code = doc.styles.add_style("Report Code", 1)
    code.base_style = doc.styles["Normal"]
    code.font.name = "Consolas"
    code.font.size = Pt(8.5)
    code.font.color.rgb = INK_SOFT
    code.paragraph_format.space_before = Pt(0)
    code.paragraph_format.space_after = Pt(0)
    code.paragraph_format.line_spacing = 1.0
    code.paragraph_format.left_indent = Cm(0.2)
    code.paragraph_format.right_indent = Cm(0.2)

    caption = doc.styles.add_style("Report Caption", 1)
    caption.base_style = doc.styles["Normal"]
    caption.font.size = Pt(9)
    caption.font.italic = True
    caption.font.color.rgb = MUTED
    caption.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    caption.paragraph_format.space_before = Pt(2)
    caption.paragraph_format.space_after = Pt(10)

    quote = doc.styles.add_style("Report Quote", 1)
    quote.base_style = doc.styles["Normal"]
    quote.font.size = Pt(10)
    quote.font.italic = True
    quote.font.color.rgb = INK_SOFT
    quote.paragraph_format.left_indent = Cm(0.4)
    quote.paragraph_format.right_indent = Cm(0.4)
    quote.paragraph_format.space_before = Pt(4)
    quote.paragraph_format.space_after = Pt(8)


def add_footer(doc: Document) -> None:
    section = doc.sections[0]
    footer = section.footer
    paragraph = footer.paragraphs[0]
    paragraph.text = ""
    paragraph.paragraph_format.tab_stops.add_tab_stop(
        Cm(16.6), WD_TAB_ALIGNMENT.RIGHT
    )
    run = paragraph.add_run("IntentMirror  |  Project Report")
    run.font.size = Pt(7.5)
    run.font.color.rgb = MUTED
    paragraph.add_run("\t")
    run = paragraph.add_run("Page ")
    run.font.size = Pt(7.5)
    run.font.color.rgb = MUTED
    add_page_number_field(paragraph)
    run = paragraph.add_run(" of ")
    run.font.size = Pt(7.5)
    run.font.color.rgb = MUTED
    add_num_pages_field(paragraph)
    for run in paragraph.runs:
        run.font.size = Pt(7.5)
        run.font.color.rgb = MUTED

    # Ask Word to refresh PAGE and NUMPAGES fields when the document opens.
    settings = doc.settings.element
    update = OxmlElement("w:updateFields")
    update.set(qn("w:val"), "true")
    settings.append(update)


# ---------------------------------------------------------------------------
# Front matter
# ---------------------------------------------------------------------------


def add_cover(doc: Document) -> None:
    for _ in range(3):
        doc.add_paragraph()

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    run = p.add_run("PROJECT REPORT")
    run.font.name = "Calibri"
    run.font.size = Pt(11)
    run.font.bold = True
    run.font.color.rgb = ACCENT
    rPr = run._r.get_or_add_rPr()
    spacing = OxmlElement("w:spacing")
    spacing.set(qn("w:val"), "60")
    rPr.append(spacing)

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run("IntentMirror")
    run.font.name = "Georgia"
    run.font.size = Pt(44)
    run.font.bold = True
    run.font.color.rgb = INK

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(16)
    run = p.add_run("An Intent-First AI Communication Assistant\nwith Meaning-Preserving Rewrites")
    run.font.name = "Georgia"
    run.font.size = Pt(19)
    run.font.color.rgb = INK_SOFT

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(12)
    run = p.add_run(
        "A full-stack web application that shows how a message may be read, "
        "captures the sender's intended meaning, and verifies that every rewrite preserves it."
    )
    run.font.size = Pt(10.5)
    run.font.color.rgb = MUTED

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(14)
    paragraph_border(p, size=18)

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run("SUBMITTED IN PARTIAL FULFILMENT OF THE REQUIREMENTS FOR THE AWARD OF THE DEGREE OF")
    run.font.size = Pt(8.5)
    run.font.bold = True
    run.font.color.rgb = MUTED

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(18)
    run = p.add_run(
        "Bachelor of Technology / Bachelor of Computer Applications / Master of Computer Applications"
    )
    run.font.size = Pt(10.5)
    run.font.bold = True

    details = [
        ("Submitted by", "[Student Name]  [PRN]\n[Student Name]  [PRN]"),
        ("Under the guidance of", "[Guide Name], [Designation]"),
        ("Department", "[Department Name]"),
        ("Institute", "[Institute Name]"),
        ("Academic year", "2025–26"),
    ]
    table = doc.add_table(rows=len(details), cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = True
    for row_index, (label, value) in enumerate(details):
        left, right = table.rows[row_index].cells
        left.width = Cm(4.6)
        right.width = Cm(11.0)
        p = left.paragraphs[0]
        p.paragraph_format.space_after = Pt(3)
        run = p.add_run(label)
        run.font.size = Pt(9.5)
        run.font.bold = True
        run.font.color.rgb = MUTED
        p = right.paragraphs[0]
        p.paragraph_format.space_after = Pt(3)
        run = p.add_run(value)
        run.font.size = Pt(10)

    # The next front-matter heading starts a new page through its style.


# ---------------------------------------------------------------------------
# Block parsing
# ---------------------------------------------------------------------------


def add_table(doc: Document, rows: list[list[str]]) -> None:
    if not rows:
        return
    columns = max(len(row) for row in rows)
    table = doc.add_table(rows=len(rows), cols=columns)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    for row_index, values in enumerate(rows):
        row = table.rows[row_index]
        set_row_cant_split(row)
        if row_index == 0:
            set_repeat_table_header(row)
        for column_index in range(columns):
            cell = row.cells[column_index]
            text = values[column_index] if column_index < len(values) else ""
            cell.text = ""
            paragraph = cell.paragraphs[0]
            paragraph.paragraph_format.space_after = Pt(1)
            paragraph.paragraph_format.line_spacing = 1.0
            add_inline(paragraph, text)
            for run in paragraph.runs:
                run.font.size = Pt(8.5)
                if row_index == 0:
                    run.font.bold = True
            if row_index == 0:
                set_cell_shading(cell, "ECE9FF")
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def add_code(doc: Document, lines: list[str]) -> None:
    paragraph = doc.add_paragraph(style="Report Code")
    paragraph_shading(paragraph, "F8F5EE")
    paragraph_border(paragraph, color="CBC4B8", size=6)
    run = paragraph.add_run("\n".join(lines))
    run.font.name = "Consolas"
    run.font.size = Pt(8.5)
    run.font.color.rgb = INK_SOFT


def add_image(doc: Document, path: str) -> None:
    image_path = ROOT / path
    if image_path.suffix.lower() == ".svg":
        image_path = image_path.with_suffix(".png")
    if not image_path.exists():
        p = doc.add_paragraph()
        run = p.add_run(f"[Missing image: {path}]")
        run.font.color.rgb = MUTED
        return
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(6)
    paragraph.paragraph_format.space_after = Pt(4)
    run = paragraph.add_run()
    width = Inches(6.3)
    if "home.png" in path:
        width = Inches(5.6)
    run.add_picture(str(image_path), width=width)


FRONT_MATTER = {
    "Certificate",
    "Declaration",
    "Acknowledgement",
    "Abstract",
    "Contents",
    "List of Figures",
    "List of Tables",
}


def parse_markdown(doc: Document, text: str) -> None:
    lines = text.splitlines()
    index = 0
    in_cover = False
    cover_depth = 0
    paragraph_lines: list[str] = []

    def flush_paragraph() -> None:
        nonlocal paragraph_lines
        if not paragraph_lines:
            return
        content = " ".join(line.strip() for line in paragraph_lines)
        paragraph_lines = []
        if not content:
            return
        p = doc.add_paragraph()
        add_inline(p, content)
        p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    while index < len(lines):
        line = lines[index]
        stripped = line.strip()

        if in_cover:
            cover_depth += line.count("<div")
            cover_depth -= line.count("</div>")
            if cover_depth <= 0:
                in_cover = False
            index += 1
            continue

        if stripped.startswith('<div class="cover">'):
            flush_paragraph()
            in_cover = True
            cover_depth = line.count("<div") - line.count("</div>")
            index += 1
            continue

        if stripped.startswith('<div class="page-break"'):
            flush_paragraph()
            index += 1
            continue

        if stripped.startswith('<p class="caption">'):
            flush_paragraph()
            caption_text = re.sub(r"<[^>]+>", "", stripped)
            p = doc.add_paragraph(style="Report Caption")
            add_inline(p, caption_text)
            index += 1
            continue

        if stripped.startswith("```"):
            flush_paragraph()
            code_lines: list[str] = []
            index += 1
            while index < len(lines) and not lines[index].strip().startswith("```"):
                code_lines.append(lines[index])
                index += 1
            add_code(doc, code_lines)
            index += 1
            continue

        if stripped.startswith("|") and index + 1 < len(lines):
            separator = lines[index + 1].strip()
            if re.match(r"^\|[\s:|\-]+\|$", separator):
                flush_paragraph()
                table_rows: list[list[str]] = []
                header = [cell.strip() for cell in stripped.strip("|").split("|")]
                table_rows.append(header)
                index += 2
                while index < len(lines) and lines[index].strip().startswith("|"):
                    row = [
                        cell.strip()
                        for cell in lines[index].strip().strip("|").split("|")
                    ]
                    table_rows.append(row)
                    index += 1
                add_table(doc, table_rows)
                continue

        if stripped.startswith("#"):
            flush_paragraph()
            match = re.match(r"^(#{1,6})\s+(.*)$", stripped)
            if match:
                level = len(match.group(1))
                heading = match.group(2).strip()
                style = {1: "Heading 1", 2: "Heading 2", 3: "Heading 3"}.get(
                    level, "Heading 4"
                )
                p = doc.add_paragraph(style=style)
                if level == 1:
                    p.paragraph_format.page_break_before = True
                if level == 2 and heading in FRONT_MATTER:
                    p.paragraph_format.page_break_before = True
                add_inline(p, heading)
                index += 1
                continue

        if stripped.startswith("> "):
            flush_paragraph()
            content = stripped[2:].strip()
            p = doc.add_paragraph(style="Report Quote")
            paragraph_shading(p, "ECE9FF")
            paragraph_border(p, color="5446D6", size=12)
            add_inline(p, content)
            index += 1
            continue

        image_match = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)$", stripped)
        if image_match:
            flush_paragraph()
            add_image(doc, image_match.group(2))
            index += 1
            continue

        bullet_match = re.match(r"^[-*]\s+(.*)$", stripped)
        if bullet_match:
            flush_paragraph()
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.space_after = Pt(3)
            add_inline(p, bullet_match.group(1))
            index += 1
            continue

        ordered_match = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if ordered_match:
            flush_paragraph()
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.8)
            p.paragraph_format.first_line_indent = Cm(-0.6)
            p.paragraph_format.space_after = Pt(3)
            run = p.add_run(f"{ordered_match.group(1)}.  ")
            run.bold = True
            add_inline(p, ordered_match.group(2))
            index += 1
            continue

        if stripped in {"<br/>", "<br>", ""}:
            if not stripped:
                flush_paragraph()
            index += 1
            continue

        if stripped.startswith("<"):
            index += 1
            continue

        paragraph_lines.append(stripped)
        index += 1

    flush_paragraph()


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main() -> None:
    doc = Document()
    setup_styles(doc)
    doc.core_properties.title = (
        "IntentMirror: An Intent-First AI Communication Assistant with "
        "Meaning-Preserving Rewrites"
    )
    doc.core_properties.subject = "Project Report"
    doc.core_properties.author = "[Student Name]"
    doc.core_properties.keywords = (
        "IntentMirror, AI communication assistant, meaning-preserving rewrites, "
        "FastAPI, React, human-in-the-loop, privacy"
    )
    doc.core_properties.comments = (
        "Phase 1 MVP project report. Student, guide, department, and institute "
        "fields are placeholders."
    )
    add_footer(doc)
    add_cover(doc)
    parse_markdown(doc, SOURCE.read_text(encoding="utf-8"))
    doc.save(OUTPUT)
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
