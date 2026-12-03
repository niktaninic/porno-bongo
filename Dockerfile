# etap 1: huta
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# etap 2: wywozimy gotowe, hutę zostawiamy w polu
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data
COPY package.json server.js teksty.json ./
COPY --from=build /app/dist ./dist
RUN mkdir /data && chown node:node /data
# root to burżuj
USER node
VOLUME /data
EXPOSE 3000
CMD ["node", "server.js"]
