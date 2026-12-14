# TLS trust anchors

`supabase-prod-ca-2021.crt` is Supabase's **public** root CA ("Supabase Root
2021 CA"), used to verify the database pooler's certificate. It is a public
certificate, not a secret.

| Field | Value |
| --- | --- |
| Subject / issuer | Supabase Root 2021 CA (self-signed) |
| Valid | 2021-04-28 to 2031-04-26 |
| SHA-256 | `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA` |

Downloaded from Supabase's published location on 2026-12-14. Confirm the
fingerprint against the Supabase dashboard (Database settings, SSL
configuration) before relying on it in production.

The pooler presents `*.pooler.supabase.com`, issued by "Supabase Intermediate
2021 CA", which chains to this root. Use it with `sslmode=verify-full`.
