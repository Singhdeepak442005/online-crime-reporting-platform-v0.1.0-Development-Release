# Online Crime Reporting Platform

A responsive, security-focused full-stack foundation for an all-in-one citizen crime/cybercrime reporting platform.

## Stack

- Frontend: React + TypeScript + Vite + Tailwind CSS
- Backend: Python + FastAPI + SQLAlchemy
- Database: PostgreSQL
- Cache / queue-ready: Redis
- AI assistance: Python rule-based service with a clean interface for future ML/LLM integration
- Evidence storage: S3-compatible storage (MinIO for local Docker development)
- Containerization: Docker Compose
- API documentation: FastAPI OpenAPI/Swagger

## Included functional areas

The application UI includes entry points for the 29 major modules discussed in the product design:

1. User Account & Profile
2. Crime Reporting
3. Financial Fraud
4. Phone / Telecom Crime
5. Lost / Stolen Mobile
6. Suspicious Website / URL
7. Email Crime
8. Social Media Crime
9. Evidence Management
10. Complaint Management
11. Police / Officer Dashboard
12. Investigation Features
13. Location Features
14. Police Station Services
15. Women & Child Safety
16. Emergency System
17. Missing Person Services
18. Stolen Property / Vehicle
19. Criminal / Wanted Information
20. Verification Services
21. AI / Smart Assistance
22. Security Features
23. Admin Dashboard
24. Notification System
25. Accessibility & Languages
26. Cyber Safety / Awareness
27. Help & Support
28. Transparency
29. Advanced Case Coordination

## Important

This is a development-ready foundation, not a certified government system. Before real deployment, add jurisdiction-specific legal/privacy requirements, independent security review, real government integrations, production identity verification, malware scanning, secure secrets management, backups, monitoring, disaster recovery and formal access-control review.

## Quick start

```bash
cp .env.example .env
docker compose up --build
```

Then open:

- Frontend: http://localhost:5173
- API docs: http://localhost:8000/docs
- MinIO: http://localhost:9001

For local development without Docker, see `backend/README.md` and `frontend/README.md`.


## v0.1.1 — Connected Deployment Preparation

This update connects the Citizen and Police frontends to the same configurable FastAPI backend via `VITE_API_URL`, adds a production build for the Police frontend, fixes authenticated complaint requests, and adds a Police cases API so submitted citizen reports can be displayed in the Police portal.

See `docs/LIVE_DEPLOYMENT.md` for deployment and environment configuration.
