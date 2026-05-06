"""
CV PDF generation service.
Produces PDF files from structured CV data using reportlab.
Shares colour palette definitions with cv_docx_service.
"""

import html
from io import BytesIO

from .cv_docx_service import TEMPLATES, _color_hex


def _e(text) -> str:
    """Escape user content before passing to ReportLab Paragraph (which parses XML)."""
    return html.escape(str(text) if text is not None else "", quote=False)


def generate_cv_pdf(data: dict, template: str = "modern") -> bytes:
    try:
        from reportlab.lib.colors import HexColor
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import ParagraphStyle
        from reportlab.lib.units import cm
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

    def section_heading(title: str) -> None:
        story.append(Spacer(1, 10))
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

    story.append(Paragraph(_e(data.get("full_name", "")), ST["name"]))

    contact_parts = [_e(x) for x in [
        data.get("email"), data.get("phone"), data.get("location"),
        data.get("linkedin"), data.get("github"), data.get("website"),
    ] if x]

    if contact_parts:
        mid = (len(contact_parts) + 1) // 2 if len(contact_parts) > 3 else len(contact_parts)
        row1 = " · ".join(contact_parts[:mid])
        row2 = " · ".join(contact_parts[mid:]) if len(contact_parts) > mid else ""
        story.append(Paragraph(row1, ST["contact"]))
        if row2:
            story.append(Paragraph(row2, ST["contact"]))

    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=ACCENT, spaceAfter=2))

    if data.get("summary"):
        section_heading("Summary")
        story.append(Paragraph(_e(data["summary"]), ST["body"]))

    if data.get("experience"):
        section_heading("Experience")
        for exp in data["experience"]:
            end_str = _e(exp.get("end_date") or "Present")
            pos  = _e(exp.get("position", ""))
            comp = _e(exp.get("company", ""))
            date_str = f"{_e(exp['start_date'])} – {end_str}" if exp.get("start_date") else ""

            block: list = []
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
                block.append(Paragraph(_e(exp["location"]), ST["meta"]))

            bullets = exp.get("bullets") or []
            if not bullets and exp.get("description"):
                bullets = [exp["description"]]
            for b in bullets:
                block.append(Paragraph(f"<bullet>•</bullet> {_e(b)}", ST["bullet"]))
            block.append(Spacer(1, 4))
            story.append(KeepTogether(block))

    if data.get("education"):
        section_heading("Education")
        for edu in data["education"]:
            degree = _e(edu.get("degree", ""))
            if edu.get("field"):
                degree += f", {_e(edu['field'])}"
            institution = _e(edu.get("institution", ""))
            start, end = _e(edu.get("start_date", "")), _e(edu.get("end_date", ""))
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
                meta.append(_e(edu["location"]))
            if edu.get("gpa"):
                meta.append(f"GPA: {_e(edu['gpa'])}")
            if meta:
                block.append(Paragraph("  ·  ".join(meta), ST["meta"]))
            block.append(Spacer(1, 4))
            story.append(KeepTogether(block))

    if data.get("skills"):
        section_heading("Skills")
        skills_table(data["skills"])

    if data.get("languages"):
        section_heading("Languages")
        items = []
        for lang in data["languages"]:
            if isinstance(lang, dict):
                l, lvl = _e(lang.get("language", "")), _e(lang.get("level", ""))
                items.append(f"{l} ({lvl})" if lvl else l)
            else:
                items.append(_e(lang))
        story.append(Paragraph("  ·  ".join(items), ST["body"]))

    if data.get("projects"):
        section_heading("Projects")
        for proj in data["projects"]:
            block: list = []
            url = _e(proj.get("url", ""))
            row = [
                Paragraph(f"<b>{_e(proj.get('name', ''))}</b>", ST["entry_left"]),
                Paragraph(url if url else "", ST["proj_url"]),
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
                    "<i>Technologies:</i> " + ", ".join(_e(t) for t in proj["technologies"]), ST["meta"]
                ))
            if proj.get("description"):
                block.append(Paragraph(_e(proj["description"]), ST["body"]))
            block.append(Spacer(1, 4))
            story.append(KeepTogether(block))

    if data.get("certifications"):
        section_heading("Certifications")
        for cert in data["certifications"]:
            issuer = _e(cert.get("issuer", ""))
            date   = _e(cert.get("date", ""))
            right  = f"{issuer}  ·  {date}" if date else issuer
            row = [
                Paragraph(f"<b>{_e(cert.get('name', ''))}</b>", ST["entry_left"]),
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
