"""
CV DOCX generation service.
Produces Word documents from structured CV data using python-docx.
Three visual templates: modern (purple accents), classic (black), minimal (grey).
"""

from io import BytesIO
from typing import Any

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

TEMPLATES: dict[str, dict[str, Any]] = {
    "modern":    {"accent": (124, 58,  237), "text": (15,  12,  40),  "muted": (100, 90,  130)},
    "classic":   {"accent": (20,  20,   20), "text": (20,  20,  20),  "muted": (100, 100, 100)},
    "minimal":   {"accent": (60,  60,   60), "text": (30,  30,  30),  "muted": (130, 130, 130)},
    "executive": {"accent": (15,  52,  110), "text": (20,  20,  20),  "muted": (90,  100, 120)},
    "tech":      {"accent": (0,   148,  95), "text": (20,  20,  20),  "muted": (80,  115, 100)},
}


def _rgb(t: tuple[int, int, int]) -> RGBColor:
    return RGBColor(*t)


def _add_border_bottom(paragraph, color_hex: str) -> None:
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), color_hex)
    pBdr.append(bottom)
    pPr.append(pBdr)


def _color_hex(rgb: tuple[int, int, int]) -> str:
    return "{:02X}{:02X}{:02X}".format(*rgb)


def generate_cv_docx(data: dict, template: str = "modern") -> bytes:
    palette = TEMPLATES.get(template, TEMPLATES["modern"])
    accent = palette["accent"]
    text_c = palette["text"]
    muted  = palette["muted"]
    hex_accent = _color_hex(accent)

    doc = Document()

    for section in doc.sections:
        section.top_margin    = Cm(2.0)
        section.bottom_margin = Cm(2.0)
        section.left_margin   = Cm(2.5)
        section.right_margin  = Cm(2.5)

    for p in doc.paragraphs:
        p._element.getparent().remove(p._element)

    def add_para(text: str = "", bold: bool = False, italic: bool = False,
                 size: int = 10, align=WD_ALIGN_PARAGRAPH.LEFT,
                 color: tuple = text_c, space_before: int = 0, space_after: int = 4) -> Any:
        p = doc.add_paragraph()
        p.alignment = align
        p.paragraph_format.space_before = Pt(space_before)
        p.paragraph_format.space_after  = Pt(space_after)
        if text:
            run = p.add_run(text)
            run.bold   = bold
            run.italic = italic
            run.font.size  = Pt(size)
            run.font.color.rgb = _rgb(color)
        return p

    def add_section_heading(title: str) -> None:
        p = add_para(title.upper(), bold=True, size=9, color=accent,
                     space_before=10, space_after=2)
        _add_border_bottom(p, hex_accent)

    def add_entry_header(left: str, right: str = "") -> None:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after  = Pt(1)
        run = p.add_run(left)
        run.bold = True
        run.font.size = Pt(11)
        run.font.color.rgb = _rgb(text_c)
        if right:
            p.add_run("  —  " + right).font.size = Pt(11)

    def add_meta(text: str) -> None:
        add_para(text, italic=True, size=9, color=muted, space_after=2)

    def add_bullet(text: str) -> None:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.left_indent  = Cm(0.4)
        p.paragraph_format.space_after  = Pt(1)
        run = p.add_run(text)
        run.font.size = Pt(10)
        run.font.color.rgb = _rgb(text_c)

    add_para(
        data.get("full_name", ""), bold=True, size=24,
        align=WD_ALIGN_PARAGRAPH.CENTER, color=accent,
        space_before=0, space_after=3,
    )

    contact_parts = [x for x in [
        data.get("email"), data.get("phone"), data.get("location"),
        data.get("linkedin"), data.get("github"), data.get("website"),
    ] if x]
    if contact_parts:
        add_para(" · ".join(contact_parts), size=9, align=WD_ALIGN_PARAGRAPH.CENTER,
                 color=muted, space_after=6)

    if data.get("summary"):
        add_section_heading("Summary")
        add_para(data["summary"], size=10, color=text_c, space_after=4)

    if data.get("experience"):
        add_section_heading("Experience")
        for exp in data["experience"]:
            end_str = exp.get("end_date") or "Present"
            add_entry_header(exp.get("position", ""), exp.get("company", ""))
            meta_parts = []
            if exp.get("start_date"):
                meta_parts.append(f"{exp['start_date']} – {end_str}")
            if exp.get("location"):
                meta_parts.append(exp["location"])
            if meta_parts:
                add_meta("  |  ".join(meta_parts))
            bullets = exp.get("bullets") or []
            if not bullets and exp.get("description"):
                bullets = [exp["description"]]
            for b in bullets:
                add_bullet(b)

    if data.get("education"):
        add_section_heading("Education")
        for edu in data["education"]:
            degree = edu.get("degree", "")
            if edu.get("field"):
                degree += f" in {edu['field']}"
            add_entry_header(degree, edu.get("institution", ""))
            meta_parts = []
            start, end = edu.get("start_date", ""), edu.get("end_date", "")
            if start:
                meta_parts.append(f"{start} – {end}" if end else start)
            if edu.get("location"):
                meta_parts.append(edu["location"])
            if edu.get("gpa"):
                meta_parts.append(f"GPA: {edu['gpa']}")
            if meta_parts:
                add_meta("  |  ".join(meta_parts))

    if data.get("skills"):
        add_section_heading("Skills")
        add_para("  ·  ".join(data["skills"]), size=10, color=text_c, space_after=4)

    if data.get("languages"):
        add_section_heading("Languages")
        items = []
        for lang in data["languages"]:
            if isinstance(lang, dict):
                l, lvl = lang.get("language", ""), lang.get("level", "")
                items.append(f"{l} ({lvl})" if lvl else l)
            else:
                items.append(str(lang))
        add_para("  ·  ".join(items), size=10, color=text_c, space_after=4)

    if data.get("projects"):
        add_section_heading("Projects")
        for proj in data["projects"]:
            name = proj.get("name", "")
            url  = proj.get("url")
            add_entry_header(name, url or "")
            if proj.get("technologies"):
                add_meta("Technologies: " + ", ".join(proj["technologies"]))
            if proj.get("description"):
                add_para(proj["description"], size=10, color=text_c, space_after=3)

    if data.get("certifications"):
        add_section_heading("Certifications")
        for cert in data["certifications"]:
            meta = cert.get("issuer", "")
            if cert.get("date"):
                meta += f"  ·  {cert['date']}"
            add_entry_header(cert.get("name", ""), meta)

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()
