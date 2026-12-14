"""The hosted database is always reached with a verified TLS connection."""
import pytest

from src.pgtls import CA_FILE, tls_kwargs


def test_ca_certificate_is_shipped():
    assert CA_FILE.is_file()
    assert b"BEGIN CERTIFICATE" in CA_FILE.read_bytes()


def test_remote_host_requires_verified_tls():
    kw = tls_kwargs("postgresql://u:p@aws-0-ap-south-1.pooler.supabase.com:6543/postgres")
    assert kw["sslmode"] == "verify-full"
    assert kw["sslrootcert"].endswith("supabase-prod-ca-2021.crt")


def test_url_cannot_weaken_tls():
    # kwargs are passed to psycopg.connect and override sslmode in the URL
    kw = tls_kwargs("postgresql://u:p@db.example.com/postgres?sslmode=disable")
    assert kw["sslmode"] == "verify-full"


@pytest.mark.parametrize("host", ["localhost", "127.0.0.1"])
def test_local_server_is_left_alone(host):
    assert tls_kwargs(f"postgresql://u:p@{host}:5432/postgres") == {}


def test_missing_custom_ca_fails_instead_of_skipping(monkeypatch):
    monkeypatch.setenv("PGSSLROOTCERT", "/nonexistent/ca.pem")
    with pytest.raises(FileNotFoundError):
        tls_kwargs("postgresql://u:p@db.example.com/postgres")
