from pathlib import Path
import re

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "设计说明书.md"
OUTPUT = ROOT / "docs" / "设计说明书.docx"


def set_font(style, name: str, size: int, bold: bool | None = None):
    style.font.name = name
    style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.rFonts
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    for attr in ("ascii", "hAnsi", "eastAsia", "cs"):
        rfonts.set(qn(f"w:{attr}"), "SimSun" if attr == "eastAsia" else name)


def add_page_number(paragraph):
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    run = OxmlElement("w:r")
    text = OxmlElement("w:t")
    text.text = "1"
    run.append(text)
    field.append(run)
    paragraph._p.append(field)


def add_run(paragraph, text: str, bold: bool = False, italic: bool = False):
    run = paragraph.add_run(text)
    run.bold = bold
    run.italic = italic
    run.font.name = "Times New Roman"
    run._element.rPr.rFonts.set(qn("w:eastAsia"), "SimSun")
    return run


def main():
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    document = Document()
    section = document.sections[0]
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)

    set_font(document.styles["Normal"], "Times New Roman", 12)
    document.styles["Normal"].paragraph_format.line_spacing = 1.1
    document.styles["Normal"].paragraph_format.space_after = Pt(6)
    set_font(document.styles["Title"], "Times New Roman", 18, True)
    set_font(document.styles["Heading 1"], "Times New Roman", 15, True)
    set_font(document.styles["Heading 2"], "Times New Roman", 13, True)
    document.styles["Heading 1"].paragraph_format.keep_with_next = True
    document.styles["Heading 1"].paragraph_format.space_before = Pt(12)
    document.styles["Heading 1"].paragraph_format.space_after = Pt(8)
    document.styles["Heading 2"].paragraph_format.keep_with_next = True

    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    add_run(header, "饭点雷达校园食堂决策平台", italic=True)
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_run(footer, "第 ")
    add_page_number(footer)
    add_run(footer, " 页")

    title = lines[0].removeprefix("# ").strip()
    p = document.add_paragraph(style="Title")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(105)
    add_run(p, title, bold=True)

    for line in lines[1:]:
        stripped = line.strip()
        if not stripped or stripped.startswith("## "):
            break
        p = document.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(10)
        add_run(p, stripped)

    document.add_page_break()
    document.add_heading("目录", level=1)
    section_titles = [line[3:].strip() for line in lines if line.startswith("## ")]
    for index, heading in enumerate(section_titles, start=1):
        p = document.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.12)
        p.paragraph_format.space_after = Pt(5)
        add_run(p, f"{index:02d}　{heading}")

    first_heading = True
    in_list = False
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("## "):
            if first_heading:
                document.add_page_break()
                first_heading = False
            else:
                document.add_page_break()
            document.add_heading(stripped[3:].strip(), level=1)
            in_list = False
            continue
        if not stripped or stripped.startswith("# "):
            in_list = False
            continue
        if stripped.startswith("### "):
            document.add_heading(stripped[4:].strip(), level=2)
            in_list = False
            continue
        if stripped.startswith("- "):
            p = document.add_paragraph(style="List Bullet")
            add_run(p, stripped[2:].strip())
            in_list = True
            continue
        p = document.add_paragraph()
        p.paragraph_format.keep_together = True
        add_run(p, re.sub(r"`([^`]+)`", r"\1", stripped))
        in_list = False

    document.core_properties.title = title
    document.core_properties.subject = "课程自主实践项目设计说明书"
    document.core_properties.author = "饭点雷达项目组"
    document.save(OUTPUT)
    print(f"Created {OUTPUT}")


if __name__ == "__main__":
    main()
