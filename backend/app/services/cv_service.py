"""
CV generation service.
Produces DOCX (python-docx) and PDF (reportlab) files from structured CV data.
Three visual templates: modern (purple accents), classic (black), minimal (grey).
"""

from io import BytesIO
from typing import Any

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

# ── Colour palettes ────────────────────────────────────────────────────────────

TEMPLATES: dict[str, dict[str, Any]] = {
    "modern":  {"accent": (124, 58,  237), "text": (15,  12,  40),  "muted": (100, 90, 130)},
    "classic": {"accent": (20,  20,   20), "text": (20,  20,  20),  "muted": (100, 100, 100)},
    "minimal": {"accent": (60,  60,   60), "text": (30,  30,  30),  "muted": (130, 130, 130)},
}


def _rgb(t: tuple[int, int, int]) -> RGBColor:
    return RGBColor(*t)


def _add_border_bottom(paragraph, color_hex: str) -> None:
    """Add a thin coloured bottom border to a paragraph (section divider)."""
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


# ── DOCX ───────────────────────────────────────────────────────────────────────

def generate_cv_docx(data: dict, template: str = "modern") -> bytes:
    palette = TEMPLATES.get(template, TEMPLATES["modern"])
    accent = palette["accent"]
    text_c = palette["text"]
    muted  = palette["muted"]
    hex_accent = _color_hex(accent)

    doc = Document()

    # Page margins
    for section in doc.sections:
        section.top_margin    = Cm(2.0)
        section.bottom_margin = Cm(2.0)
        section.left_margin   = Cm(2.5)
        section.right_margin  = Cm(2.5)

    # Remove default empty paragraph added by python-docx
    for p in doc.paragraphs:
        p._element.getparent().remove(p._element)

    # ── Helpers ────────────────────────────────────────────────────────────────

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
        p = add_para(text, italic=True, size=9, color=muted, space_after=2)
        return p

    def add_bullet(text: str) -> None:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.left_indent  = Cm(0.4)
        p.paragraph_format.space_after  = Pt(1)
        run = p.add_run(text)
        run.font.size = Pt(10)
        run.font.color.rgb = _rgb(text_c)

    # ── Name ──────────────────────────────────────────────────────────────────
    name_p = add_para(
        data.get("full_name", ""), bold=True, size=24,
        align=WD_ALIGN_PARAGRAPH.CENTER, color=accent,
        space_before=0, space_after=3,
    )

    # ── Contact line ──────────────────────────────────────────────────────────
    contact_parts = [x for x in [
        data.get("email"), data.get("phone"), data.get("location"),
        data.get("linkedin"), data.get("github"), data.get("website"),
    ] if x]
    if contact_parts:
        cp = add_para(" · ".join(contact_parts), size=9, align=WD_ALIGN_PARAGRAPH.CENTER,
                      color=muted, space_after=6)

    # ── Summary ───────────────────────────────────────────────────────────────
    if data.get("summary"):
        add_section_heading("Summary")
        add_para(data["summary"], size=10, color=text_c, space_after=4)

    # ── Experience ────────────────────────────────────────────────────────────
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

    # ── Education ────────────────────────────────────────────────────────────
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

    # ── Skills ───────────────────────────────────────────────────────────────
    if data.get("skills"):
        add_section_heading("Skills")
        add_para("  ·  ".join(data["skills"]), size=10, color=text_c, space_after=4)

    # ── Languages spoken ─────────────────────────────────────────────────────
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

    # ── Projects ─────────────────────────────────────────────────────────────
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

    # ── Certifications ────────────────────────────────────────────────────────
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


# ── PDF ────────────────────────────────────────────────────────────────────────

def generate_cv_pdf(data: dict, template: str = "modern") -> bytes:
    try:
        from reportlab.lib.colors import HexColor, white
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import ParagraphStyle
        from reportlab.lib.units import cm, mm
        from reportlab.platypus import (
            HRFlowable, KeepTogether, Paragraph,
            SimpleDocTemplate, Spacer, Table, TableStyle,
        )
    except ImportError:
        raise RuntimeError("reportlab is not installed. Install it with: pip install reportlab")

    PAGE_W, _ = A4
    L_MARGIN = 2.2 * cm
    R_MARGIN = 2.2 * cm
    CONTENT_W = PAGE_W - L_MARGIN - R_MARGIN

    palette = TEMPLATES.get(template, TEMPLATES["modern"])
    ACCENT = HexColor("#{:02X}{:02X}{:02X}".format(*palette["accent"]))
    MUTED  = HexColor("#{:02X}{:02X}{:02X}".format(*palette["muted"]))
    DARK   = HexColor("#1e1b3a") if template == "modern" else HexColor("#111111")
    LIGHT_BG = HexColor("#{:02X}{:02X}{:02X}".format(
        palette["accent"][0] // 6 + 235,
        palette["accent"][1] // 6 + 235,
        palette["accent"][2] // 6 + 235,
    ))

    def S(name: str, **kw) -> ParagraphStyle:
        return ParagraphStyle(name, **kw)

    ST = {
        "name":       S("name",    fontSize=26, fontName="Helvetica-Bold",
                         textColor=ACCENT, alignment=TA_CENTER,
                         spaceBefore=0, spaceAfter=4, leading=30),
        "contact":    S("contact", fontSize=8.5, textColor=MUTED,
                         alignment=TA_CENTER, spaceAfter=0, leading=12),
        "section":    S("section", fontSize=8.5, fontName="Helvetica-Bold",
                         textColor=ACCENT, spaceBefore=0, spaceAfter=2,
                         letterSpacing=0.8),
        "body":       S("body",    fontSize=9.5, textColor=DARK,
                         spaceAfter=3, leading=14),
        "entry_left": S("entry_left", fontSize=11, fontName="Helvetica-Bold",
                         textColor=DARK, spaceAfter=0, leading=14),
        "entry_right":S("entry_right", fontSize=8.5, textColor=MUTED,
                         fontName="Helvetica-Oblique", alignment=TA_RIGHT,
                         spaceAfter=0, leading=14),
        "meta":       S("meta",    fontSize=8.5, textColor=MUTED,
                         fontName="Helvetica-Oblique", spaceAfter=2, leading=12),
        "bullet":     S("bullet",  fontSize=9.5, textColor=DARK,
                         leftIndent=10, firstLineIndent=0,
                         spaceAfter=2, leading=14),
        "skill_tag":  S("skill_tag", fontSize=9, textColor=DARK,
                         spaceAfter=0, leading=12),
        "proj_url":   S("proj_url", fontSize=8, textColor=MUTED,
                         fontName="Helvetica-Oblique", spaceAfter=1),
    }

    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        topMargin=1.8 * cm, bottomMargin=1.8 * cm,
        leftMargin=L_MARGIN, rightMargin=R_MARGIN,
    )
    story: list = []

    # ── Helpers ────────────────────────────────────────────────────────────────

    def section_heading(title: str) -> None:
        story.append(Spacer(1, 10))
        # Coloured bar + uppercase label in a table
        tbl = Table(
            [[Paragraph(title.upper(), ST["section"])]],
            colWidths=[CONTENT_W],
        )
        tbl.setStyle(TableStyle([
            ("LINEBELOW", (0, 0), (-1, -1), 1, ACCENT),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 4))

    def entry_header(left: str, right: str = "") -> None:
        """Position/degree on left, date on right — in a two-cell table."""
        row = [
            Paragraph(f"<b>{left}</b>", ST["entry_left"]),
            Paragraph(right, ST["entry_right"]) if right else Paragraph("", ST["entry_right"]),
        ]
        tbl = Table([row], colWidths=[CONTENT_W * 0.72, CONTENT_W * 0.28])
        tbl.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ]))
        story.append(tbl)

    def add_meta(text: str) -> None:
        story.append(Paragraph(text, ST["meta"]))

    def add_bullet(text: str) -> None:
        story.append(Paragraph(f"<bullet>•</bullet> {text}", ST["bullet"]))

    def skills_table(items: list[str]) -> None:
        """Render skills as a compact wrapped tag-row using a multi-column table."""
        cols = 4
        rows = [items[i:i + cols] for i in range(0, len(items), cols)]
        col_w = CONTENT_W / cols
        tbl_data = []
        for row in rows:
            while len(row) < cols:
                row = row + [""]
            tbl_data.append([Paragraph(f"• {s}" if s else "", ST["skill_tag"]) for s in row])

        tbl = Table(tbl_data, colWidths=[col_w] * cols)
        tbl.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(tbl)

    # ── Header ─────────────────────────────────────────────────────────────────

    story.append(Paragraph(data.get("full_name", ""), ST["name"]))

    contact_parts = [x for x in [
        data.get("email"), data.get("phone"), data.get("location"),
        data.get("linkedin"), data.get("github"), data.get("website"),
    ] if x]

    # Split into two rows if > 3 items to avoid overflow
    if contact_parts:
        mid = (len(contact_parts) + 1) // 2 if len(contact_parts) > 3 else len(contact_parts)
        row1 = " · ".join(contact_parts[:mid])
        row2 = " · ".join(contact_parts[mid:]) if len(contact_parts) > mid else ""
        story.append(Paragraph(row1, ST["contact"]))
        if row2:
            story.append(Paragraph(row2, ST["contact"]))

    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=ACCENT, spaceAfter=2))

    # ── Summary ────────────────────────────────────────────────────────────────
    if data.get("summary"):
        section_heading("Summary")
        story.append(Paragraph(data["summary"], ST["body"]))

    # ── Experience ─────────────────────────────────────────────────────────────
    if data.get("experience"):
        section_heading("Experience")
        for exp in data["experience"]:
            end_str = exp.get("end_date") or "Present"
            pos  = exp.get("position", "")
            comp = exp.get("company", "")
            date_str = f"{exp['start_date']} – {end_str}" if exp.get("start_date") else ""

            block: list = []
            # Header row: "Position — Company" | "Date"
            block_row = [
                Paragraph(f"<b>{pos}</b>  <font color='#{_color_hex(palette['muted'])}'>·</font>  {comp}", ST["entry_left"]),
                Paragraph(date_str, ST["entry_right"]),
            ]
            hdr_tbl = Table([block_row], colWidths=[CONTENT_W * 0.72, CONTENT_W * 0.28])
            hdr_tbl.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]))
            block.append(hdr_tbl)

            if exp.get("location"):
                block.append(Paragraph(exp["location"], ST["meta"]))

            bullets = exp.get("bullets") or []
            if not bullets and exp.get("description"):
                bullets = [exp["description"]]
            for b in bullets:
                block.append(Paragraph(f"<bullet>•</bullet> {b}", ST["bullet"]))
            block.append(Spacer(1, 4))
            story.append(KeepTogether(block))

    # ── Education ──────────────────────────────────────────────────────────────
    if data.get("education"):
        section_heading("Education")
        for edu in data["education"]:
            degree = edu.get("degree", "")
            if edu.get("field"):
                degree += f", {edu['field']}"
            institution = edu.get("institution", "")
            start, end = edu.get("start_date", ""), edu.get("end_date", "")
            date_str = f"{start} – {end}" if (start and end) else start

            block: list = []
            row = [
                Paragraph(f"<b>{degree}</b>  <font color='#{_color_hex(palette['muted'])}'>·</font>  {institution}", ST["entry_left"]),
                Paragraph(date_str, ST["entry_right"]),
            ]
            hdr_tbl = Table([row], colWidths=[CONTENT_W * 0.72, CONTENT_W * 0.28])
            hdr_tbl.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]))
            block.append(hdr_tbl)
            meta = []
            if edu.get("location"):
                meta.append(edu["location"])
            if edu.get("gpa"):
                meta.append(f"GPA: {edu['gpa']}")
            if meta:
                block.append(Paragraph("  ·  ".join(meta), ST["meta"]))
            block.append(Spacer(1, 4))
            story.append(KeepTogether(block))

    # ── Skills ─────────────────────────────────────────────────────────────────
    if data.get("skills"):
        section_heading("Skills")
        skills_table(data["skills"])

    # ── Languages ──────────────────────────────────────────────────────────────
    if data.get("languages"):
        section_heading("Languages")
        items = []
        for lang in data["languages"]:
            if isinstance(lang, dict):
                l, lvl = lang.get("language", ""), lang.get("level", "")
                items.append(f"{l} ({lvl})" if lvl else l)
            else:
                items.append(str(lang))
        story.append(Paragraph("  ·  ".join(items), ST["body"]))

    # ── Projects ───────────────────────────────────────────────────────────────
    if data.get("projects"):
        section_heading("Projects")
        for proj in data["projects"]:
            block: list = []
            url = proj.get("url", "")
            right = url if url else ""
            row = [
                Paragraph(f"<b>{proj.get('name', '')}</b>", ST["entry_left"]),
                Paragraph(right, ST["proj_url"]),
            ]
            hdr_tbl = Table([row], colWidths=[CONTENT_W * 0.65, CONTENT_W * 0.35])
            hdr_tbl.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]))
            block.append(hdr_tbl)
            if proj.get("technologies"):
                block.append(Paragraph(
                    "<i>Technologies:</i> " + ", ".join(proj["technologies"]), ST["meta"]
                ))
            if proj.get("description"):
                block.append(Paragraph(proj["description"], ST["body"]))
            block.append(Spacer(1, 4))
            story.append(KeepTogether(block))

    # ── Certifications ─────────────────────────────────────────────────────────
    if data.get("certifications"):
        section_heading("Certifications")
        for cert in data["certifications"]:
            issuer = cert.get("issuer", "")
            date   = cert.get("date", "")
            right  = f"{issuer}  ·  {date}" if date else issuer
            row = [
                Paragraph(f"<b>{cert.get('name', '')}</b>", ST["entry_left"]),
                Paragraph(right, ST["entry_right"]),
            ]
            tbl = Table([row], colWidths=[CONTENT_W * 0.65, CONTENT_W * 0.35])
            tbl.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]))
            story.append(tbl)

    doc.build(story)
    return buf.getvalue()
