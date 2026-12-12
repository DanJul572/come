# syntax=docker/dockerfile:1
#
# ONE image for the whole app. docker-compose.yml starts it twice with different
# commands: once as the API (Express) and once as the web (Next.js).

ARG NODE_VERSION=24

# ---------- base: Node + pnpm ----------
FROM node:${NODE_VERSION}-bookworm-slim AS base
# openssl: required by the Prisma schema engine (prisma migrate deploy at startup).
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json ./
# Download the exact pnpm version from "packageManager" once, at build time.
RUN corepack enable && corepack install

# ---------- build: install everything, compile api + web ----------
FROM base AS build
# Manifests first: this layer (the slow install) is reused while only source code changes.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
# prisma/ is needed by the api "postinstall" (prisma generate).
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN pnpm install --frozen-lockfile

COPY . .
# Baked into the Next.js build: where the web container forwards /api/* (the api service).
ARG API_INTERNAL_URL=http://api:4000
ENV API_INTERNAL_URL=${API_INTERNAL_URL}
RUN pnpm --filter @come/api build && pnpm --filter @come/web build

# ---------- runtime: production dependencies + build output only ----------
FROM base AS runtime
ENV NODE_ENV=production
COPY --chown=node:node pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=node:node packages/shared packages/shared
COPY --chown=node:node apps/api/package.json apps/api/prisma.config.ts apps/api/
COPY --chown=node:node apps/api/prisma apps/api/prisma
# Example images copied into every invitation bought online (fitur 16 rule 13a).
COPY --chown=node:node apps/api/assets apps/api/assets
COPY --chown=node:node apps/web/package.json apps/web/next.config.ts apps/web/
# Static files served by Next.js as they are, e.g. /templates/<slug>/thumbnail.jpg (fitur 03).
COPY --chown=node:node apps/web/public apps/web/public
# /app/uploads: mount point of the "uploads" volume. Created here, owned by node, so a
# NEW volume starts with that owner and the API (running as node) can write to it.
RUN pnpm install --frozen-lockfile --prod && mkdir -p /app/uploads && chown -R node:node /app

COPY --from=build --chown=node:node /app/apps/api/dist apps/api/dist
COPY --from=build --chown=node:node /app/apps/web/.next apps/web/.next

# Never run the app as root inside the container.
USER node
EXPOSE 3000 4000
# The real command is chosen per service in docker-compose.yml.
CMD ["node", "--version"]
