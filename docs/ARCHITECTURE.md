# Architecture

## Citizen flow

What happened?
→ Guided incident description
→ AI-assisted category suggestion
→ Relevant fields only
→ Evidence upload
→ Complaint ID
→ Status timeline
→ Notifications

## Services

React/TypeScript handles the responsive citizen interface.

FastAPI exposes REST APIs.

PostgreSQL stores structured records.

Redis is available for OTP/session/cache/rate-limit/background-job patterns.

MinIO provides S3-compatible object storage for local evidence development.

## Security boundary

Sensitive evidence should never be exposed directly to the browser through public bucket URLs. Production should use authenticated, short-lived signed URLs and strict authorization.

## Production hardening checklist

- Replace development secrets.
- Add migrations (Alembic).
- Add comprehensive authorization dependencies.
- Add refresh-token/session rotation.
- Add MFA and verified identity workflows where legally required.
- Add antivirus/malware scanning for uploads.
- Add content-disposition/content-type controls.
- Add immutable/tamper-evident audit logging.
- Add rate limiting at the API gateway.
- Add CSP and other security headers.
- Add automated tests and security tests.
- Add observability and alerting.
- Add backup/restore testing.
- Perform independent penetration testing.
- Verify all government/legal integrations and retention rules.
