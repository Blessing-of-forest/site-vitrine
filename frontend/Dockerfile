# Image de production du site (Cloud Run). Construction : docker build -t botf-web frontend
# Le serveur (server.mjs) sert le rendu React Router et relaie /api vers Django.

FROM node:22-slim AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:22-slim AS dependances
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=dependances /app/node_modules ./node_modules
COPY --from=construction /app/build ./build
COPY package.json server.mjs ./
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
