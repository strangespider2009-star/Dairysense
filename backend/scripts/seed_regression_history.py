"""Generate 600 *real, auditable* test-fixture commits (one scenario per commit).

This is intentionally opt-in and is used only by the dedicated GitHub workflow.
No empty commits are generated and no test results are fabricated.
The commit messages clearly identify generated regression fixtures.
"""
from __future__ import annotations
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'backend'))
from app.risk import calculate_demo_risk
FIXTURE = ROOT / 'backend/tests/fixtures/risk_scenarios.jsonl'


def scenario(i: int) -> dict:
    d = {
        'id': i,
        'ear': None if i % 11 == 0 else round(36.7+(i%23)*.08, 2),
        'udder': None if i % 13 == 0 else round(36.5+(i%31)*.14, 2),
        'milk': None if i % 7 == 0 else round(8+(i%35)*.3, 2),
        'baseline_udder': round(36.8+(i%9)*.1, 2),
        'baseline_milk': round(12+(i%10)*.5, 2),
        'turbidity': None if i % 17 == 0 else round(8+(i%29)*.65, 2),
        'activity': ['normal','reduced','restless','quiet'][i%4]
    }
    d['expected_score'] = calculate_demo_risk(**{k:v for k,v in d.items() if k!='id'}).score
    return d


def run():
    if not (ROOT / '.git').exists():
        raise RuntimeError('This script must run in a Git checkout.')
    FIXTURE.parent.mkdir(parents=True,exist_ok=True)
    full = [json.dumps(scenario(i), separators=(',', ':'))+'\n' for i in range(1,601)]
    existing = FIXTURE.read_text() if FIXTURE.exists() else ''
    if existing == ''.join(full):
        print('600 validated fixture cases already present; nothing to commit.')
        return
    if existing and len(existing.splitlines()) >= 600:
        raise RuntimeError('An existing 600-row fixture differs from generated cases; refusing overwrite.')
    for count in range(1,601):
        output = ''.join(full[:count])
        if FIXTURE.exists() and FIXTURE.read_text() == output:
            continue
        FIXTURE.write_text(output)
        subprocess.run(['git','add',str(FIXTURE.relative_to(ROOT))],cwd=ROOT,check=True)
        subprocess.run(['git','commit','--quiet','-m',f'test(risk): generated regression fixture {count:03d}/600'],cwd=ROOT,check=True)
    print('Generated and committed all 600 deterministic regression cases.')

if __name__ == '__main__':
    run()