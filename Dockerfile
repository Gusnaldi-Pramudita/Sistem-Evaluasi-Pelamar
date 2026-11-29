FROM node:24.11.1-bookworm-slim AS dasar

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

FROM dasar AS dependensi

COPY package.json package-lock.json ./
RUN npm ci
COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN npx prisma generate

FROM dependensi AS pembangun

COPY . .
COPY automasi/n8n/workflow ./automasi/n8n/workflow
RUN npx prisma generate && npm run build

FROM dependensi AS migrator

COPY infrastruktur/skrip/validasi-pengguna-lama.mjs ./infrastruktur/skrip/validasi-pengguna-lama.mjs
COPY infrastruktur/skrip/validasi-pengguna-lama.d.mts ./infrastruktur/skrip/validasi-pengguna-lama.d.mts
COPY infrastruktur/skrip/migrasi-pengguna.ts ./infrastruktur/skrip/migrasi-pengguna.ts
COPY prisma/seed.ts ./prisma/seed.ts
COPY pengujian/uji-integrasi-docker.ts ./pengujian/uji-integrasi-docker.ts
CMD ["sh", "-c", "npm run basis-data:migrasi:deploy && npm run migrasi:pengguna-json"]

FROM dasar AS runtime

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN mkdir -p /app/storage/documents \
  && chown -R node:node /app

COPY --from=pembangun --chown=node:node /app/.next/standalone ./
COPY --from=pembangun --chown=node:node /app/.next/static ./.next/static
COPY --from=pembangun --chown=node:node /app/public ./public

USER node
EXPOSE 3000

CMD ["node", "server.js"]
