# Melody for Two: Next.js site + Express API in one image, one process, one port.

# ---- build: install everything, compile client and server ----
FROM node:22-slim AS build
WORKDIR /app

COPY client/package.json client/package-lock.json client/
COPY server/package.json server/package-lock.json server/
# Hosts like Coolify inject NODE_ENV as a build arg; force dev dependencies so the build tools are always installed.
RUN npm --prefix client ci --include=dev && npm --prefix server ci --include=dev

COPY client client
COPY server server

# NEXT_PUBLIC_* values are baked into the browser bundle at build time.
ARG NEXT_PUBLIC_REQUIRE_PAYMENT=false
ARG NEXT_PUBLIC_USE_MOCK_API=false
ENV NEXT_PUBLIC_API_URL="" \
    NEXT_PUBLIC_REQUIRE_PAYMENT=$NEXT_PUBLIC_REQUIRE_PAYMENT \
    NEXT_PUBLIC_USE_MOCK_API=$NEXT_PUBLIC_USE_MOCK_API \
    NEXT_TELEMETRY_DISABLED=1

RUN NODE_ENV=production npm --prefix client run build && npm --prefix server run build

# ---- runtime: production dependencies and build output only ----
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=4000 \
    DATA_FILE=/data/db.json \
    LOCAL_STORAGE_DIR=/data/storage

COPY client/package.json client/package-lock.json client/
COPY server/package.json server/package-lock.json server/
RUN npm --prefix client ci --omit=dev && npm --prefix server ci --omit=dev && npm cache clean --force

COPY --from=build /app/client/.next client/.next
COPY --from=build /app/client/next.config.ts client/next.config.ts
COPY --from=build /app/server/dist server/dist

# Records and audio live on a volume so they survive container restarts.
RUN mkdir -p /data/storage && chown -R node:node /data
VOLUME /data

USER node
WORKDIR /app/server
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"

CMD ["node", "dist/main.js"]
