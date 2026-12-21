import ai
from grading import grade_qcm, final_score

EXAM = {"questions": [
    *[{"id": f"q{i}", "domain": "D", "type": "qcm", "points": 3, "correct": 1} for i in range(4)],
    *[{"id": f"r{i}", "domain": "D", "type": "redaction", "points": 2} for i in range(4)]]}

def test_qcm_full_marks_without_any_llm_call(monkeypatch):
    def boom(*a, **k): raise AssertionError("LLM must not be called")
    monkeypatch.setattr(ai, "complete_json", boom)
    earned, total, _ = grade_qcm(EXAM, {f"q{i}": "1" for i in range(4)})
    assert (earned, total) == (12.0, 12.0)
    assert final_score(EXAM, earned, {}) == 12.0          # 12 of 20 points, written part ungraded

def test_wrong_and_missing_answers_score_zero():
    assert grade_qcm(EXAM, {"q0": "0"})[0] == 0.0

def test_llm_awards_are_clamped_to_question_points():
    assert final_score(EXAM, 0.0, {"r0": 99, "r1": -3}) == 2.0