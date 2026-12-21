import pytest
from session_plan import template_for

@pytest.mark.parametrize("minutes", range(10, 301))
def test_blocks_fit_requested_time(minutes):
    assert sum(m for _, m in template_for(minutes)) <= minutes

def test_ten_minutes_is_not_thirty():
    assert sum(m for _, m in template_for(10)) < 30

def test_legacy_45_unchanged():
    assert [t for t, _ in template_for(45)] == ["errors", "learn", "exercises", "quiz", "summary"]