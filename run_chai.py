#!/usr/bin/env python3
"""Set up and run Chai & Co. on Kali or Debian."""

import os
from pathlib import Path
import secrets
import shlex
import shutil
import subprocess
import sys


PROJECT = Path(__file__).resolve().parent
PORT = 55436


def run(*args, env=None):
    subprocess.run(args, cwd=PROJECT, env=env, check=True)


def postgres_tools():
    config = shutil.which("pg_config")
    candidates = []
    if config:
        result = subprocess.run(
            [config, "--bindir"], capture_output=True, text=True, check=True
        )
        candidates.append(Path(result.stdout.strip()))
    candidates.extend(sorted(Path("/usr/lib/postgresql").glob("*/bin"), reverse=True))
    for directory in candidates:
        if all((directory / tool).is_file() for tool in ("initdb", "pg_ctl", "psql")):
            return directory
    raise RuntimeError("Install PostgreSQL with: sudo apt install postgresql")


def main():
    if not shutil.which("node") or not shutil.which("npm"):
        raise RuntimeError("Install Node.js 22 LTS or newer with npm.")
    run("node", "-e", "process.exit(Number(process.versions.node.split('.')[0]) < 22 ? 1 : 0)")
    if os.geteuid() == 0:
        raise RuntimeError("Run python3 run_chai.py as your regular user. PostgreSQL cannot run as root.")

    tools = postgres_tools()
    state_home = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share")
    state = state_home / "chai-and-co"
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    data = state / "postgres"
    password_file = state / "postgres-password"
    try:
        fd = os.open(password_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        pass
    else:
        with os.fdopen(fd, "w") as handle:
            handle.write(secrets.token_hex(32) + "\n")

    if not (data / "PG_VERSION").exists():
        print("Creating the local PostgreSQL database...", flush=True)
        run(tools / "initdb", "-D", data, "-U", "chai", "-A", "scram-sha-256",
            f"--pwfile={password_file}", "-E", "UTF8")

    env = os.environ.copy()
    password = password_file.read_text().strip()
    env["DATABASE_URL"] = f"postgresql://chai:{password}@127.0.0.1:{PORT}/postgres"
    env["PGPASSWORD"] = password
    control = tools / "pg_ctl"
    status = subprocess.run([control, "-D", data, "status"], stdout=subprocess.DEVNULL)
    started = False
    try:
        if status.returncode:
            run(control, "-D", data, "-l", state / "postgres.log",
                "-o", f"-h 127.0.0.1 -p {PORT} -k {shlex.quote(str(state))}", "-w", "start")
            started = True
        print("Preparing the database...", flush=True)
        run(tools / "psql", "-X", "-w", "-h", "127.0.0.1", "-p", str(PORT),
            "-U", "chai", "-d", "postgres", "-v", "ON_ERROR_STOP=1",
            "-f", PROJECT / "database.sql", env=env)
        print("Installing project dependencies...", flush=True)
        run("npm", "ci")
        print("Starting Chai & Co. at http://127.0.0.1:5173", flush=True)
        run("npm", "run", "dev", "--", "--host", "127.0.0.1", "--port", "5173",
            "--strictPort", "--open", env=env)
    finally:
        if started:
            subprocess.run([control, "-D", data, "-m", "fast", "-w", "stop"], check=False)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
    except subprocess.CalledProcessError as error:
        print(f"Setup stopped while running {Path(error.cmd[0]).name}. See the output above.",
              file=sys.stderr)
        sys.exit(1)
    except (OSError, RuntimeError) as error:
        print(f"Setup stopped: {error}", file=sys.stderr)
        sys.exit(1)
