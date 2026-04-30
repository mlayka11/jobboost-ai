from collections import Counter
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.analysis import Analysis, AnalysisType
from app.models.user import User
from app.schemas.analysis import AnalysisOut

router = APIRouter()


@router.get("/skill-gaps")
def get_skill_gaps(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analyses = db.query(Analysis).filter(
        Analysis.user_id == current_user.id,
        Analysis.analysis_type == AnalysisType.CV_JOB_MATCH,
    ).all()

    skill_counter: Counter = Counter()
    for analysis in analyses:
        missing = analysis.result.get("missing_skills", [])
        if isinstance(missing, list):
            for skill in missing:
                if isinstance(skill, str) and skill.strip():
                    skill_counter[skill.strip()] += 1

    gaps = [
        {"skill": skill, "frequency": count, "percentage": round(count / len(analyses) * 100) if analyses else 0}
        for skill, count in skill_counter.most_common(30)
    ]
    return {"gaps": gaps, "total_analyses": len(analyses)}


@router.get("/cv-score-history")
def cv_score_history(
    limit: int = Query(30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analyses = (
        db.query(Analysis)
        .filter(
            Analysis.user_id == current_user.id,
            Analysis.analysis_type == AnalysisType.CV_ANALYSIS,
        )
        .order_by(Analysis.created_at.asc())
        .limit(limit)
        .all()
    )

    points = []
    for a in analyses:
        score = a.result.get("overall_score")
        if isinstance(score, (int, float)):
            points.append({
                "date": a.created_at.isoformat(),
                "score": int(score),
                "analysis_id": str(a.id),
            })
    return {"history": points}


@router.get("/", response_model=list[AnalysisOut])
def list_analyses(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    analysis_type: AnalysisType | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Analysis).filter(Analysis.user_id == current_user.id)
    if analysis_type is not None:
        q = q.filter(Analysis.analysis_type == analysis_type.value)
    return q.order_by(Analysis.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/count")
def count_analyses(
    analysis_type: AnalysisType | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from sqlalchemy import func as sqlfunc
    q = db.query(sqlfunc.count(Analysis.id)).filter(Analysis.user_id == current_user.id)
    if analysis_type is not None:
        q = q.filter(Analysis.analysis_type == analysis_type.value)
    return {"count": q.scalar() or 0}


# NOTE: /{analysis_id}/export/latex MUST be registered before /{analysis_id}
# to prevent FastAPI from interpreting "export" as an analysis_id.
@router.get("/{analysis_id}/export/latex")
def export_cover_letter_latex(
    analysis_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analysis = db.query(Analysis).filter(
        Analysis.id == analysis_id,
        Analysis.user_id == current_user.id,
    ).first()
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    if analysis.analysis_type != AnalysisType.COVER_LETTER:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only cover letter analyses can be exported as LaTeX")

    cover_letter: str = analysis.result.get("cover_letter", "")
    if not cover_letter:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="No cover letter content found")

    author = current_user.full_name or current_user.email
    tex = _build_latex(cover_letter, author)
    filename = f"cover_letter_{analysis_id}.tex"
    return Response(
        content=tex.encode("utf-8"),
        media_type="application/x-latex",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _build_latex(cover_letter: str, author: str) -> str:
    def escape(text: str) -> str:
        replacements = {
            "&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#",
            "_": r"\_", "{": r"\{", "}": r"\}", "~": r"\textasciitilde{}",
            "^": r"\textasciicircum{}",
        }
        for char, repl in replacements.items():
            text = text.replace(char, repl)
        return text

    body = escape(cover_letter)
    body = body.replace("\n\n", "\n\n\\medskip\n\n")

    return rf"""\documentclass[12pt,a4paper]{{letter}}
\usepackage[utf8]{{inputenc}}
\usepackage[T1]{{fontenc}}
\usepackage[margin=2.5cm]{{geometry}}
\usepackage{{microtype}}
\usepackage{{parskip}}

\signature{{{escape(author)}}}

\begin{{document}}

\begin{{letter}}{{}}

\opening{{}}

{body}

\closing{{Cordialement,}}

\end{{letter}}
\end{{document}}
"""


@router.get("/{analysis_id}", response_model=AnalysisOut)
def get_analysis(
    analysis_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analysis = db.query(Analysis).filter(
        Analysis.id == analysis_id,
        Analysis.user_id == current_user.id,
    ).first()
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return analysis
