"""Repair and save the FIREBASE_SERVICE_ACCOUNT secret for this job.

Copying the key file on a phone often breaks the private key (line breaks get
added or "\\n" gets turned into real line breaks). This rebuilds the key from
its base64 body so either version works. The secret is never printed.
"""
import json
import os
import re
import sys

raw = os.environ.get("SA", "").strip()
if not raw:
    sys.exit("FIREBASE_SERVICE_ACCOUNT secret is empty or missing.")

key_match = re.search(r'"private_key"\s*:\s*"(.*?)-----END PRIVATE KEY-----(?:\\n|\s)*"', raw, re.S)
if not key_match:
    sys.exit('Could not find "private_key" in FIREBASE_SERVICE_ACCOUNT. Paste the whole key file.')

body = key_match.group(1)
body = body.replace("-----BEGIN PRIVATE KEY-----", "").replace("\\n", "")
body = re.sub(r"\s+", "", body)
if not re.fullmatch(r"[A-Za-z0-9+/=]+", body):
    sys.exit("The private key in FIREBASE_SERVICE_ACCOUNT looks damaged. Re-copy the key file.")
lines = [body[i:i + 64] for i in range(0, len(body), 64)]
pem = "-----BEGIN PRIVATE KEY-----\n" + "\n".join(lines) + "\n-----END PRIVATE KEY-----\n"

# Swap the key out, flatten any stray line breaks, and parse the rest.
placeholder = '"private_key": "__KEY__"'
rest = raw[:key_match.start()] + placeholder + raw[key_match.end():]
rest = re.sub(r"[\r\n\t]+", "", rest)  # phone copies add line breaks mid-value
try:
    data = json.loads(rest)
except json.JSONDecodeError as e:
    sys.exit(f"FIREBASE_SERVICE_ACCOUNT is not valid JSON near character {e.pos}. Re-copy the whole key file.")
data["private_key"] = pem

missing = [k for k in ("type", "project_id", "client_email") if k not in data]
if missing:
    sys.exit("FIREBASE_SERVICE_ACCOUNT is missing: " + ", ".join(missing))

path = os.path.join(os.environ["RUNNER_TEMP"], "sa.json")
with open(path, "w") as f:
    json.dump(data, f)
with open(os.environ["GITHUB_ENV"], "a") as f:
    f.write(f"GOOGLE_APPLICATION_CREDENTIALS={path}\n")
print("Service account ready for project", data["project_id"])
