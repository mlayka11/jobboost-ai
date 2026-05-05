from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field

# Coerce numeric outputs (e.g. 3, true) to string — Mistral often returns bare numbers
_coerce_str = BeforeValidator(lambda v: str(v) if not isinstance(v, str) else v)
CoercedStr = Annotated[str, _coerce_str]


class StrictAIModel(BaseModel):
    model_config = ConfigDict(extra="ignore")


class ScoreFeedback(StrictAIModel):
    score: int = Field(ge=0, le=100)
    feedback: str = Field(min_length=1)


class CVKeywords(StrictAIModel):
    found: list[str]
    missing: list[str]


class CVAnalysisContract(StrictAIModel):
    overall_score: int = Field(ge=0, le=100)
    summary: str = Field(min_length=1)
    strengths: list[str]
    weaknesses: list[str]
    structure: ScoreFeedback
    clarity: ScoreFeedback
    keywords: CVKeywords
    action_items: list[str]


class CoverLetterContract(StrictAIModel):
    cover_letter: str = Field(min_length=1)
    key_points_highlighted: list[str]
    tone_used: str = Field(min_length=1)


class InterviewQuestion(StrictAIModel):
    question: str = Field(min_length=1)
    category: str = Field(min_length=1)
    tip: str = Field(min_length=1)
    sample_answer_structure: str = Field(min_length=1)


class InterviewPrepContract(StrictAIModel):
    questions: list[InterviewQuestion]
    general_tips: list[str]
    topics_to_prepare: list[str]


class ChallengeExample(StrictAIModel):
    input: CoercedStr
    output: CoercedStr
    explanation: str = ""


class StarterCode(StrictAIModel):
    python: str
    javascript: str
    java: str
    cpp: str


class ChallengeTestCase(StrictAIModel):
    input: CoercedStr
    expected_output: CoercedStr


class CodingChallengeContract(StrictAIModel):
    title: str = Field(min_length=1)
    difficulty: Literal["Easy", "Medium", "Hard"]
    description: str = Field(min_length=1)
    examples: list[ChallengeExample]
    constraints: list[str]
    hints: list[str]
    expected_topics: list[str]
    starter_code: StarterCode
    test_cases: list[ChallengeTestCase]


class CodeEvalContract(StrictAIModel):
    score: int = Field(ge=0, le=100)
    verdict: Literal["Correct", "Partially Correct", "Incorrect"]
    time_complexity: str
    space_complexity: str
    feedback: str
    strengths: list[str]
    issues: list[str]
    optimal_approach: str
    improved_code_hint: str


class CVMatchContract(StrictAIModel):
    match_score: int = Field(ge=0, le=100)
    verdict: Literal["Strong Match", "Good Match", "Partial Match", "Weak Match"]
    matched_skills: list[str]
    missing_skills: list[str]
    matched_experience: list[str]
    gaps: list[str]
    recommendations: list[str]


class AnswerEvalContract(StrictAIModel):
    score: int = Field(ge=0, le=100)
    feedback: str
    strengths: list[str]
    improvements: list[str]
    improved_answer_hint: str


class ColdEmailContract(StrictAIModel):
    subject: str
    email_body: str
    key_hooks: list[str]
    follow_up_tip: str


class ExtractedJobContract(StrictAIModel):
    job_title: str | None
    company: str | None
    location: str | None
    job_description: str = Field(min_length=1)


class CVExperienceContract(StrictAIModel):
    company: str
    position: str
    start_date: str
    end_date: str | None = None
    location: str | None = None
    description: str = ""
    bullets: list[str]


class CVEducationContract(StrictAIModel):
    institution: str
    degree: str
    field: str | None = None
    start_date: str
    end_date: str | None = None
    gpa: str | None = None
    location: str | None = None


class CVLanguageContract(StrictAIModel):
    language: str
    level: str


class CVProjectContract(StrictAIModel):
    name: str
    description: str
    technologies: list[str]
    url: str | None = None


class CVCertificationContract(StrictAIModel):
    name: str
    issuer: str
    date: str | None = None


class CVOptimizeContract(StrictAIModel):
    full_name: str
    email: str
    phone: str | None = None
    location: str | None = None
    linkedin: str | None = None
    github: str | None = None
    website: str | None = None
    summary: str
    experience: list[CVExperienceContract]
    education: list[CVEducationContract]
    skills: list[str]
    languages: list[CVLanguageContract]
    projects: list[CVProjectContract]
    certifications: list[CVCertificationContract]


class ATSKeyword(StrictAIModel):
    keyword: str
    occurrences: int = Field(ge=0)
    importance: Literal["high", "medium", "low"]


class ATSMissingKeyword(StrictAIModel):
    keyword: str
    importance: Literal["high", "medium", "low"]
    suggestion: str


class ATSScanContract(StrictAIModel):
    ats_score: int = Field(ge=0, le=100)
    verdict: Literal["Pass", "Borderline", "Fail"]
    matched_keywords: list[ATSKeyword]
    missing_keywords: list[ATSMissingKeyword]
    formatting_flags: list[str]
    section_scores: dict[str, int]
    quick_wins: list[str]
    summary: str


class FollowupEmailContract(StrictAIModel):
    subject: str
    email_body: str
    tone_note: str


class OfferScores(StrictAIModel):
    compensation: int = Field(ge=0, le=100)
    growth: int = Field(ge=0, le=100)
    work_life_balance: int = Field(ge=0, le=100)
    culture: int = Field(ge=0, le=100)
    priorities_match: int = Field(ge=0, le=100)


class OfferComparisonItem(StrictAIModel):
    name: str
    scores: OfferScores
    overall_score: int = Field(ge=0, le=100)
    pros: list[str]
    cons: list[str]
    red_flags: list[str]


class OfferCompareContract(StrictAIModel):
    recommendation: str
    reasoning: str
    offers: list[OfferComparisonItem]
    negotiation_tips: list[str]


class LinkedInOptimizeContract(StrictAIModel):
    overall_score: int = Field(ge=0, le=100)
    headline_rewrite: str
    summary_rewrite: str
    section_scores: dict[str, int]
    missing_sections: list[str]
    keyword_gaps: list[str]
    quick_wins: list[str]
    ssr_tips: list[str]
