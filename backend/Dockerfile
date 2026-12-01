FROM node:22-alpine

WORKDIR /app

# Copiamos primero los archivos de dependencias para aprovechar la caché de Docker
COPY package*.json ./
RUN npm install

# Copiamos el resto del código 
COPY . .

EXPOSE 3000

# En desarrollo usamos tsx; para producción se compilaría con tsc
CMD ["npx", "tsx", "src/index.ts"]