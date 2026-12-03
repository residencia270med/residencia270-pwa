# Imagem de produção do MEDCORE PEP
FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev && npm install --no-save prisma tsx

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates postgresql-client && rm -rf /var/lib/apt/lists/* \
  && useradd -r -u 1001 medcore && mkdir -p /data/storage && chown medcore /data/storage
COPY --from=build --chown=medcore /app /app
USER medcore
ENV STORAGE_DIR=/data/storage
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
