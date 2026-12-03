FROM python:3.12-slim
WORKDIR /app
COPY ponte.py .
ENV TZ=America/Fortaleza PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends tzdata && rm -rf /var/lib/apt/lists/*
CMD ["python", "ponte.py"]
