"""
Runs uvicorn as a plain (non---reload) subprocess and restarts it on file
changes using watchfiles directly, instead of uvicorn's own --reload.

uvicorn's built-in --reload uses Python multiprocessing internally, which on
Windows has proven unreliable in this project: WatchFiles sometimes logs
"Reloading..." but the worker process never actually gets replaced, leaving
a stale process silently serving old code. Managing a single plain
subprocess ourselves - waiting for it to fully exit before starting the next
one - avoids that failure mode entirely.
"""

import subprocess
import sys

from watchfiles import watch

CMD = [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"]


def main() -> None:
    process = subprocess.Popen(CMD)
    try:
        for changes in watch("app"):
            print(f"[dev_server] Detected changes: {changes}. Restarting...", flush=True)
            process.terminate()
            process.wait()
            process = subprocess.Popen(CMD)
    except KeyboardInterrupt:
        pass
    finally:
        process.terminate()
        process.wait()


if __name__ == "__main__":
    main()
