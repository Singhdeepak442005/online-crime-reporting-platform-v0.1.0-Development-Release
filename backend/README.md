# Backend

FastAPI service.

## Local run

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The Docker Compose setup is recommended because PostgreSQL, Redis and MinIO are included.
