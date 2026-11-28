"""Demonstration-only scoring: NOT trained, calibrated, or clinically validated.
No reading => no score. Multiple signals + individual baseline are preferred.
Do not use for automatic diagnosis or treatment decisions.
"""
from dataclasses import dataclass

@dataclass
class Risk:
    score: int|None
    factors: list[str]
    sufficient: bool


def calculate_demo_risk(ear:float|None,udder:float|None,milk:float|None,
                        baseline_udder:float|None=None,baseline_milk:float|None=None,
                        turbidity:float|None=None,activity:str|None=None)->Risk:
    measurements=sum(v is not None for v in (ear,udder,milk,turbidity))
    if measurements<2:
        return Risk(None,['Insufficient recent independent measurements'],False)
    score=9;factors=[]
    if udder is not None and baseline_udder is not None:
        delta=udder-baseline_udder
        if delta>0.9:score+=min(32,int(delta*16));factors.append('Udder surface temperature above individual baseline')
    if milk is not None and baseline_milk is not None and baseline_milk>0:
        drop=(baseline_milk-milk)/baseline_milk
        if drop>.12:score+=min(29,int(drop*95));factors.append('Milk yield lower than individual baseline')
    if turbidity is not None and turbidity>16:
        score+=13;factors.append('Milk turbidity elevated relative to demo reference')
    if activity and activity.lower() in ('reduced','restless','reduced activity'):
        score+=12;factors.append('Activity deviating from normal pattern')
    return Risk(min(100,score),factors,True)
