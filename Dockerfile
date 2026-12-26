# Cherished Melodies: song funnels (Next.js) + song API (Express) in one image, one process, one port.

# ---- build: install everything, compile client and server ----
FROM node:22-slim AS build
WORKDIR /app

COPY client/package.json client/package-lock.json client/
COPY server/package.json server/package-lock.json server/
# Hosts like Coolify inject NODE_ENV as a build arg; force dev dependencies so the build tools are always installed.
RUN npm --prefix client ci --include=dev && npm --prefix server ci --include=dev

COPY client client
COPY server server

# NEXT_PUBLIC_* values are baked into the pages at build time (client/.env is not copied).
ARG NEXT_PUBLIC_WEBSITE_NAME="Cherished Melodies"
ARG NEXT_PUBLIC_DOMAIN_HOST=cherishedmelodies.com
ARG NEXT_PUBLIC_DEFAULT_META_TITLE="Cherished Melodies"
ARG NEXT_PUBLIC_GTM_CONTAINER_ID=
ARG NEXT_PUBLIC_CLARITY_ID=
ARG NEXT_PUBLIC_JITSU_URL=https://tracking.adstiacms.com/p.js
ARG NEXT_PUBLIC_IP_ADDRESS_API_KEY=
ARG NEXT_PUBLIC_VOLUUM_URL=
# Pabbly webhook for each lead (sent through server.adstiacms.com); empty = no Pabbly.
ARG NEXT_PUBLIC_PABBLY_WEBHOOK_URL=
# Business tag on every Jitsu event ("ad" = Adstia), as on the other Adstia sites.
ARG NEXT_PUBLIC_COMPANY=
ARG NEXT_PUBLIC_KNOWN_VLSID=
ENV NEXT_PUBLIC_WEBSITE_NAME=$NEXT_PUBLIC_WEBSITE_NAME \
    NEXT_PUBLIC_DOMAIN_HOST=$NEXT_PUBLIC_DOMAIN_HOST \
    NEXT_PUBLIC_DEFAULT_META_TITLE=$NEXT_PUBLIC_DEFAULT_META_TITLE \
    NEXT_PUBLIC_GTM_CONTAINER_ID=$NEXT_PUBLIC_GTM_CONTAINER_ID \
    NEXT_PUBLIC_CLARITY_ID=$NEXT_PUBLIC_CLARITY_ID \
    NEXT_PUBLIC_JITSU_URL=$NEXT_PUBLIC_JITSU_URL \
    NEXT_PUBLIC_IP_ADDRESS_API_KEY=$NEXT_PUBLIC_IP_ADDRESS_API_KEY \
    NEXT_PUBLIC_VOLUUM_URL=$NEXT_PUBLIC_VOLUUM_URL \
    NEXT_PUBLIC_PABBLY_WEBHOOK_URL=$NEXT_PUBLIC_PABBLY_WEBHOOK_URL \
    NEXT_PUBLIC_COMPANY=$NEXT_PUBLIC_COMPANY \
    NEXT_PUBLIC_KNOWN_VLSID=$NEXT_PUBLIC_KNOWN_VLSID \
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
# Static files (videos, audio, fonts, section scripts) and the page markup read at runtime.
COPY --from=build /app/client/public client/public
COPY --from=build /app/client/content client/content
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
