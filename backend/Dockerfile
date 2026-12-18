# Stage 1: Base
FROM python:3.13-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
WORKDIR /app

# Pillow / psycopg 
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Stage 2: Development (Hot Reload & Uvicorn ASGI)
FROM base AS development
COPY . .
RUN mkdir -p /app/staticfiles /app/media/public /app/media/private
EXPOSE 8000
CMD ["uvicorn", "backend.asgi:application", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# Stage 3: Production (Non-Root User + Gunicorn UvicornWorker)
FROM base AS production
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser
COPY . .
RUN mkdir -p /app/staticfiles /app/media/public /app/media/private && \
    chown -R appuser:appgroup /app
USER appuser
EXPOSE 8000
CMD ["gunicorn", "backend.asgi:application", "-k", "uvicorn.workers.UvicornWorker", "--bind", "0.0.0.0:8000", "--workers", "2", "--timeout", "60"]
