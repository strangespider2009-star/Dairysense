from app.risk import calculate_demo_risk

def test_missing_data_has_no_score():
    risk=calculate_demo_risk(None,None,None)
    assert risk.score is None and not risk.sufficient

def test_multiple_anomalies_raise_provisional_score():
    healthy=calculate_demo_risk(37.1,37.1,14.0,37.1,14.0,11,'normal')
    flagged=calculate_demo_risk(37.8,39.1,10.5,37.1,14.0,20,'reduced')
    assert healthy.score is not None and flagged.score is not None
    assert flagged.score > healthy.score
    assert len(flagged.factors)>=3

def test_score_never_above_100():
    risk=calculate_demo_risk(38,45,1,36,30,60,'restless')
    assert risk.score is not None and 0<=risk.score<=100
