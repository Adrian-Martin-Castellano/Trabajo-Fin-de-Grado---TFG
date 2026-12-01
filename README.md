# Guía de Despliegue y Uso con Docker – Proyecto AdaptaIslas (TFG)

Este proyecto utiliza **Docker** y **Docker Compose** para aislar las dependencias y levantar todo el ecosistema (base de datos semántica **GraphDB**, **Backend Proxy RBAC** en TypeScript y pipeline **ETL** en Python) de forma reproducible sin necesidad de instalar entornos locales.

---

## 1. Requisitos previos

* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/Mac) o Docker Engine + Docker Compose v2 (Linux).
* Asegurarse de que los puertos **`3000`** (Backend) y **`7200`** (GraphDB) están libres en el equipo anfitrión.

---

## 2. Estructura del entorno contenedorizado

```text
adappta-tfg/
├── docker-compose.yml        # Orquestación de servicios, redes y volúmenes
├── backend/
│   ├── Dockerfile            # Entorno Node.js 22 + TypeScript
│   ├── package.json
│   └── src/
├── etl/
│   ├── Dockerfile            # Entorno Python 3.12 + librerías científicas/RDF
│   ├── requirements.txt
│   └── main.py
└── ontology/
    └── SEMVO.ttl             # Ontología formal montada en GraphDB y ETL
```
## 3. Puesta en marcha (Paso a paso)

### Paso 1: Construir las imágenes y levantar los servicios principales
Desde la raíz del proyecto (donde se encuentra `docker-compose.yml`), ejecuta:

```bash
docker compose up -d --build
```

Esto levantará en segundo plano:
1. **`adappta-graphdb`:** Accesible desde el navegador en `http://localhost:7200`.
2. **`adappta-backend`:** API REST segura escuchando en `http://localhost:3000` (con recarga automática mediante `tsx watch`).

### Paso 2: Configurar el repositorio en GraphDB (solo la primera vez)
1. Abre `http://localhost:7200` en tu navegador.
2. Ve a **Setup > Repositories > Create new repository > GraphDB Repository**.
3. Asigna el ID **`adappta`** y guarda la configuración.
4. *(Opcional)* Importa la ontología desde la pestaña **Import > Server files**, donde encontrarás la carpeta `ontology/` montada automáticamente.

### Paso 3: Ejecutar el pipeline ETL (Carga de datos)
El contenedor de Python está configurado bajo un perfil bajo demanda (`profiles: ["etl"]`) para no ejecutarse de forma continua. Para procesar los datos y poblar GraphDB, lanza:

```bash
docker compose --profile etl run --rm etl
```

> *El parámetro `--rm` elimina el contenedor temporal automáticamente una vez finalizada la carga.*

---

## 4. Verificación rápida de endpoints (Backend RBAC)

Una vez levantados los contenedores y cargados los datos, puedes comprobar el funcionamiento de las rutas públicas y privadas:

* **Consulta pública (sin token):**

```bash
curl -s "http://localhost:3000/api/public/datos"
```

* **Generar token JWT de prueba (`technician` o `researcher`):**

```bash
curl -s -X POST "http://localhost:3000/api/public/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"investigador_ull","role":"researcher"}'
```

* **Consulta privada (con cabecera `Authorization`):**

```bash
curl -s "http://localhost:3000/api/private/datos" \
  -H "Authorization: Bearer <PEGA_AQUI_EL_TOKEN>"
```

---

## 5. Comandos útiles de mantenimiento

| Acción | Comando |
| :--- | :--- |
| **Ver estado de los contenedores** | `docker compose ps` |
| **Ver logs en tiempo real del backend** | `docker compose logs -f backend` |
| **Detener los servicios (conservando datos)** | `docker compose down` |
| **Reconstruir tras instalar nuevas dependencias** (`package.json` o `requirements.txt`) | `docker compose up -d --build` |
| **Reiniciar desde cero borrando la base de datos** | `docker compose down -v` |


 rutas privadas y rutas publicas (json web token, middleware mas eficiente)
 imagen en formato EPS
 tener en cuenta que se respete open API, buscar algo de ontologia open API