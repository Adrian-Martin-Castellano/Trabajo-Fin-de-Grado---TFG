# Pruebas a realizar

# 1. Ruta pública (sin token -> devuelve solo 39 filas)
curl -s "http://localhost:3000/api/public/datos" | head -c 250 && echo -e "\n"

# 2. Intentar entrar a ruta privada SIN token (debe dar error 401)
curl -i -s "http://localhost:3000/api/private/datos" | head -n 10 && echo -e "\n"

# 3. Hacer login como TECHNICIAN, guardar el token y consultar ruta privada (devuelve 45 filas)
TOKEN_TECH=$(curl -s -X POST "http://localhost:3000/api/public/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"tecnico_ull","role":"technician"}' | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

curl -s "http://localhost:3000/api/private/datos" \
  -H "Authorization: Bearer $TOKEN_TECH" | head -c 250 && echo -e "\n"

# 4. Hacer login como RESEARCHER y consultar ruta privada (devuelve 50 filas + ve_datos_censurados: true)
TOKEN_RES=$(curl -s -X POST "http://localhost:3000/api/public/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"investigador_econ","role":"researcher"}' | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

curl -s "http://localhost:3000/api/private/datos" \
  -H "Authorization: Bearer $TOKEN_RES" | head -c 250 && echo -e "\n"