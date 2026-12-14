"""TLS settings for connections to the hosted Postgres.

Remote servers are always reached with ``sslmode=verify-full`` against the
Supabase root CA shipped in ``configs/tls``: encrypted, certificate checked,
host name checked. Plain libpq defaults (``prefer``) encrypt but accept any
certificate and silently fall back to plaintext.

These keyword arguments are passed to ``psycopg.connect`` and override any
``sslmode`` written in the URL, so a URL cannot weaken them. Local servers
(``localhost``) are left alone. ``PGSSLROOTCERT`` supplies a different CA for a
self-managed server; verification is not turned off.
"""
from __future__ import annotations

import os
from pathlib import Path
from urllib.parse import urlsplit

CA_FILE = Path(__file__).resolve().parents[1] / "configs" / "tls" / "supabase-prod-ca-2021.crt"
_LOCAL = {"localhost", "127.0.0.1", "::1"}


def tls_kwargs(url: str) -> dict[str, str]:
    """Keyword arguments for ``psycopg.connect(url, **tls_kwargs(url))``."""
    host = urlsplit(url).hostname or ""
    if host in _LOCAL:
        return {}
    root = os.environ.get("PGSSLROOTCERT") or str(CA_FILE)
    if not Path(root).is_file():
        raise FileNotFoundError(f"CA certificate not found: {root}")
    return {"sslmode": "verify-full", "sslrootcert": root}
