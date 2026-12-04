from pathlib import Path
import pymupdf

pdf = Path("PROJECT_REPORT.pdf")
doc = pymupdf.open(pdf)
total = doc.page_count
for index, page in enumerate(doc):
    if index == 0:
        continue
    width, height = page.rect.width, page.rect.height
    page.insert_text((42, height - 22), "IntentMirror  |  Project Report",
                     fontsize=7.5, color=(0.41, 0.38, 0.44), fontname="helv")
    page.insert_text((width - 92, height - 22), f"{index + 1} / {total}",
                     fontsize=7.5, color=(0.41, 0.38, 0.44), fontname="helv")
tmp = pdf.with_suffix(".numbered.pdf")
doc.save(tmp, garbage=4, deflate=True)
doc.close()
tmp.replace(pdf)
print(f"Added page numbers to {total} pages -> {pdf}")
