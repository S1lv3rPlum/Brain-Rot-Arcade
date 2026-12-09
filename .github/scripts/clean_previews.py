"""Delete Firebase preview links (channels named prNN) whose pull request is
already closed or merged, so new pull requests have room for a preview.

Usage: python3 clean_previews.py owner/repo
Needs GOOGLE_APPLICATION_CREDENTIALS (set by clean_service_account.py) and GH_TOKEN.
"""
import json
import re
import subprocess
import sys

PROJECT = 'brain-rot-59f0f'
repo = sys.argv[1]


def firebase(*args):
    out = subprocess.run(['npx', '--yes', 'firebase-tools@13', *args, '--project', PROJECT, '--json'],
                         capture_output=True, text=True)
    try:
        return json.loads(out.stdout)
    except json.JSONDecodeError:
        print(out.stdout[-500:], out.stderr[-500:])
        return {}


def pr_state(number):
    out = subprocess.run(['gh', 'api', f'repos/{repo}/pulls/{number}', '--jq', '.state'],
                         capture_output=True, text=True)
    return out.stdout.strip() or 'unknown'


channels = firebase('hosting:channel:list').get('result', {}).get('channels', [])
names = [c.get('name', '').rsplit('/', 1)[-1] for c in channels]
print('Preview channels now:', ', '.join(names) or 'none')
removed = 0
for name in names:
    m = re.fullmatch(r'pr(\d+)', name)
    if not m:
        continue  # never touch "live" or anything we didn't make
    state = pr_state(m.group(1))
    if state != 'closed':
        continue
    res = firebase('hosting:channel:delete', name, '--force')
    ok = res.get('status') == 'success'
    removed += ok
    print(f'{name}: pull request closed, preview removed' if ok else f'{name}: could not remove ({res})')
print(f'Removed {removed} old preview(s).')
