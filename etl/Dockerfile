FROM python:3.12-slim

WORKDIR /app

# Instalamos librerías de Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos los scripts ETL
COPY . .

# Ejecuta el pipeline ETL (ajusta el nombre de tu script principal)
CMD ["python", "run_etl.py"]