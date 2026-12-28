"""Run one authenticated, loopback-only design preview. Both modes use disposable data."""
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / ".preview"
BASELINE = "25863ed9c73878d8213a6ebeb96a25fcea6d468b"
PID_FILE = PRIVATE / "server.pid"
BASE = PRIVATE / "original"

def stop():
    if not PID_FILE.is_file():
        return
    pid = int(PID_FILE.read_text())
    command = subprocess.run(["ps", "-p", str(pid), "-o", "command="], capture_output=True, text=True, timeout=5).stdout
    if command:
        binaries = [str(d / "node_modules/next/dist/bin/next") for d in (ROOT, BASE)]
        if not any(binary in command for binary in binaries) or os.getpgid(pid) != pid:
            raise SystemExit("Preview PID identity changed; refusing to signal it.")
        os.killpg(pid, signal.SIGTERM)
        import time
        for _ in range(50):
            try:
                os.killpg(pid, 0)
            except ProcessLookupError:
                break
            time.sleep(.1)
        else:
            raise SystemExit("Preview did not stop in five seconds.")
    PID_FILE.unlink(missing_ok=True)

def original():
    if not (BASE / "node_modules/next/dist/bin/next").exists():
        BASE.mkdir(exist_ok=True)
        with tempfile.TemporaryFile() as archive:
            subprocess.run(["git", "archive", BASELINE], cwd=ROOT, stdout=archive, check=True, timeout=60)
            archive.seek(0)
            with tarfile.open(fileobj=archive) as files:
                files.extractall(BASE, filter="data")
        subprocess.run(["cp", "-cR", str(ROOT / "node_modules"), str(BASE / "node_modules")], check=True, timeout=180)
        shutil.copyfile(ROOT / ".env.local", BASE / ".env.local")
        (BASE / ".env.local").chmod(0o600)
        (BASE / ".data").mkdir(mode=0o700, exist_ok=True)
        shutil.copyfile(PRIVATE / "baseline.json", BASE / ".data/state.json")
    return BASE

def start(mode):
    if PID_FILE.exists():
        raise SystemExit("Run the stop command first.")
    if not (ROOT / ".env.local").is_file() or not (PRIVATE / "baseline.json").is_file():
        raise SystemExit("The isolated preview credentials and fixture are required.")
    workspace = original() if mode == "baseline" else ROOT
    env = {key: os.environ[key] for key in ("PATH","HOME","TMPDIR","LANG") if key in os.environ}
    env.update(DATABASE_URL="", OPENAI_API_KEY="", CRON_SECRET="", NEXT_TELEMETRY_DISABLED="1")
    subprocess.run([shutil.which("node"), "scripts/prepare-public-assets.mjs"], cwd=workspace, env=env, check=True, timeout=30)
    with (PRIVATE / "server.log").open("ab") as log:
        proc = subprocess.Popen([shutil.which("node"), str(workspace / "node_modules/next/dist/bin/next"),
            "dev","--webpack","--hostname","127.0.0.1","--port","4063"], cwd=workspace, env=env,
            stdout=log, stderr=log, start_new_session=True)
    PID_FILE.write_text(str(proc.pid))
    print(mode, "preview at http://127.0.0.1:4063")

if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) == 2 else "start"
    if action == "stop": stop()
    elif action == "login":
        password = next(line.partition("=")[2] for line in (ROOT / ".env.local").read_text().splitlines() if line.startswith("APP_PASSWORD="))
        subprocess.run(["pbcopy"],input=password,text=True,check=True,timeout=5)
        print("Disposable preview password copied.")
    elif action in ("start", "baseline"): start(action)
    else: raise SystemExit("Use start, stop, baseline or login.")
