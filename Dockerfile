# Stage 1: Build React + Vite frontend with same-origin /api base URL
FROM node:20-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_BASE_URL=/api
RUN npm run build

# Stage 2: Django + Gunicorn + WhiteNoise + SVM ML Pipeline
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_DEBUG=False \
    MPLCONFIGDIR=/tmp/matplotlib

WORKDIR /app

# Install backend & ML dependencies
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy project code & dataset
COPY backend/ ./backend/
COPY dataset/ ./dataset/
COPY ml_training/ ./ml_training/
COPY StressLevelDataset.csv ./StressLevelDataset.csv

# Copy built frontend into /app/frontend_dist for WhiteNoise + SPA serving
COPY --from=frontend-builder /app/frontend/dist ./frontend_dist

# Retrain SVM pipeline inside the Linux container to guarantee exact sklearn/numpy compatibility
RUN python ml_training/train_model.py

# Collect static files
WORKDIR /app/backend
RUN python manage.py collectstatic --noinput

EXPOSE 8000

CMD ["sh", "-c", "python manage.py migrate --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2 --timeout 120"]
