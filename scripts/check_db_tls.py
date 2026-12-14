"""Check how a database connection is encrypted. Read-only; prints no secrets.

    python scripts/check_db_tls.py --env-file docking.env --var DOCKING_DATABASE_URL

Connects with several TLS modes and reports which succeed, so a deployment can
tell whether it is encrypted, whether the server certificate is verified, and
whether the server would accept an unencrypted connection. Every connection runs
only ``select 1`` / ``pg_stat_ssl`` and the connection string is never printed.

Exit code 0 only if ``verify-full`` against the pinned Supabase CA succeeds.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from urllib.parse import urlsplit

import psycopg
from dotenv import dotenv_values

CA = Path(__file__).resolve().parents[1] / "configs" / "tls" / "supabase-prod-ca-2021.crt"
OPTIONS = "-c search_path=amr,public"


def attempt(url: str, **kw) -> tuple[bool, str]:
    try:
        with psycopg.connect(url, connect_timeout=15, options=OPTIONS, prepare_threshold=None, **kw) as c:
            c.execute("select 1").fetchone()
            return True, "encrypted" if c.pgconn.ssl_in_use else "NOT encrypted"
    except Exception as e:  # report the class and first line only; never the URL
        return False, f"{type(e).__name__}: {str(e).splitlines()[0][:110] if str(e) else ''}"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--env-file", required=True)
    ap.add_argument("--var", default="DATABASE_URL")
    a = ap.parse_args()
    url = dotenv_values(a.env_file).get(a.var)
    if not url:
        print(f"{a.var} is not set in {a.env_file}")
        return 2
    u = urlsplit(url)
    print(f"host {u.hostname}:{u.port}  user-ref {(u.username or '').split('.')[-1]}  "
          f"sslmode-in-url {dict(p.split('=', 1) for p in u.query.split('&') if '=' in p).get('sslmode', 'absent')}")
    results = {
        "verify-full + pinned Supabase CA": attempt(url, sslmode="verify-full", sslrootcert=str(CA)),
        "verify-full + system trust store": attempt(url, sslmode="verify-full", sslrootcert="system"),
        "require (encrypted, unverified)": attempt(url, sslmode="require"),
        "disable (plaintext)": attempt(url, sslmode="disable"),
    }
    for name, (ok, detail) in results.items():
        print(f"  {'OK  ' if ok else 'FAIL'} {name:36s} {detail}")
    good = results["verify-full + pinned Supabase CA"][0]
    print("RESULT:", "authenticated TLS works with the pinned CA" if good else "authenticated TLS FAILED")
    if results["disable (plaintext)"][0]:
        print("WARNING: the server accepts plaintext connections; the client must insist on TLS.")
    return 0 if good else 1


if __name__ == "__main__":
    sys.exit(main())
