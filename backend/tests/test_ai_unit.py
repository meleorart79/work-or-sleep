import asyncio
import pytest
import ai
from ai_schemas import ProofAnalysis

def test_extract_json_strips_think_fences_and_trailing_text():
    raw = '<think>hmm</think>\n```json\n{"a": 1}\n```\nvoilà'
    assert ai.extract_json(raw) == {"a": 1}

def test_extract_json_repairs_latex_backslashes():
    assert ai.extract_json('{"x": "a \\le b"}')["x"] == "a \\le b"

def test_complete_json_repairs_once(monkeypatch):
    calls = []
    async def fake(system, prompt, **kw):
        calls.append(prompt)
        return "pas du json" if len(calls) == 1 else '{"score": 55.4, "verdict": "ok", "hints": ["a"]}'
    monkeypatch.setattr(ai, "complete", fake)
    out = asyncio.run(ai.complete_json("s", "p", ProofAnalysis))
    assert out["score"] == 55 and len(calls) == 2

def test_complete_json_gives_up(monkeypatch):
    async def fake(system, prompt, **kw):
        return "toujours invalide"
    monkeypatch.setattr(ai, "complete", fake)
    with pytest.raises(ai.AIError) as ei:
        asyncio.run(ai.complete_json("s", "p", ProofAnalysis))
    assert ei.value.code == "ai_bad_output"