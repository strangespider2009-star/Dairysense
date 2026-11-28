"""Deterministic 600-case regression fixture for the demo scoring function.
Each case is a distinct input vector and asserted against its recorded result.
This is software regression testing, not clinical validation.
"""
import json
from pathlib import Path
import pytest
from app.risk import calculate_demo_risk

FIXTURES = Path(__file__).with_name('fixtures') / 'risk_scenarios.jsonl'
CASES = [json.loads(line) for line in FIXTURES.read_text().splitlines() if line.strip()]

@pytest.mark.parametrize('scenario', CASES, ids=lambda x: f"scenario-{x['id']:03d}")
def test_demo_risk_regression(scenario):
    params = {key: scenario[key] for key in ('ear','udder','milk','baseline_udder','baseline_milk','turbidity','activity')}
    result = calculate_demo_risk(**params)
    assert result.score == scenario['expected_score']
    assert result.sufficient == (scenario['expected_score'] is not None)
