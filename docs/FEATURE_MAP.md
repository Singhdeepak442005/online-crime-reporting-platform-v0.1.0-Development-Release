# Feature Map

The product plan contains 29 major modules and 12 high-level problem areas.

The frontend intentionally exposes a small number of citizen-friendly entry points. The 29 modules should be treated as service/backend complexity, not as 29 menu choices.

Core UX principle:

> Don't make the citizen understand the system. Make the system understand the citizen.

The current scaffold implements the foundation for:
- authentication
- complaint creation
- complaint listing
- AI-assisted incident analysis
- evidence upload to S3-compatible storage
- responsive citizen UI
- platform module catalog
- Dockerized infrastructure

The remaining modules are represented as an extensible service catalog and should be implemented progressively after the core workflow is validated.
