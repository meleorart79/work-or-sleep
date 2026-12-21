"""Schémas de validation des sorties LLM."""
from typing import List, Optional, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

class _M(BaseModel):
    model_config = ConfigDict(coerce_numbers_to_str=True)

VIZ_TYPES = {"function", "sequence", "linear-transform", "sets", "truth-table", "none"}

class Viz(_M):
    type: str = "none"
    title: str = ""
    default: Optional[str] = None

    @field_validator("type")
    @classmethod
    def _known(cls, v):
        return v if v in VIZ_TYPES else "none"

class Guided(_M):
    question: str
    steps: List[str] = Field(min_length=1)
    solution: str

class Auto(_M):
    question: str
    answer: str

class ProofStmt(_M):
    statement: str
    hint: str = ""

class QuizQ(_M):
    question: str
    options: List[str] = Field(min_length=2)
    correct: int
    explanation: str = ""

    @model_validator(mode="after")
    def _in_range(self):
        if not 0 <= self.correct < len(self.options):
            raise ValueError("correct hors limites")
        return self

class NotionPartA(_M):
    intro: str
    definition: str
    examples: List[str] = Field(min_length=1)
    counterexamples: List[str] = Field(min_length=1)
    visualization: Viz = Field(default_factory=Viz)
    pitfalls: List[str] = Field(min_length=1)
    summary: str

class NotionPartB(_M):
    guided_exercises: List[Guided] = Field(min_length=1)
    autonomous_exercises: List[Auto] = Field(min_length=1)
    proof: ProofStmt
    quiz: List[QuizQ] = Field(min_length=2)

class Issue(_M):
    type: str
    description: str

class ProofAnalysis(_M):
    score: float
    verdict: str
    strengths: List[str] = []
    issues: List[Issue] = []
    hints: List[str] = Field(min_length=1)
    next_step: str = ""

    @field_validator("score")
    @classmethod
    def _clamp(cls, v):
        return int(max(0, min(100, round(v))))

class ExamQuestion(_M):
    id: str
    domain: str
    points: float = 0
    type: Literal["qcm", "redaction"]
    question: str
    options: Optional[List[str]] = None
    correct: Optional[int] = None
    expected: str = ""

    @model_validator(mode="after")
    def _qcm_ok(self):
        if self.type == "qcm":
            if not self.options or len(self.options) < 2:
                raise ValueError("qcm sans options")
            if self.correct is None or not 0 <= self.correct < len(self.options):
                raise ValueError("qcm sans bonne réponse valide")
        return self

class Exam(_M):
    title: str
    duration_minutes: int = 120
    questions: List[ExamQuestion] = Field(min_length=3)

class DomainReport(_M):
    domain: str
    mastered: bool
    comment: str = ""

class QuestionResult(_M):
    question_id: str
    points_awarded: float = 0
    comment: str = ""

class ExamReport(_M):
    score: float = 0.0
    per_question: List[QuestionResult] = []
    by_domain: List[DomainReport] = []
    mastered_points: List[str] = []
    gaps: List[str] = []
    recommendations: List[str] = []
    verdict: str = ""

    @field_validator("score")
    @classmethod
    def _clamp(cls, v):
        return max(0.0, min(20.0, float(v)))