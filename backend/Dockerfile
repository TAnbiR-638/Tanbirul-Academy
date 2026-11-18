# Strapi 5 production image.
# Used by `docker compose --profile app up` locally, and picked up automatically
# by Railway when the service root directory is `backend`.

# ---- build: install deps (native modules need a toolchain) and build the admin
FROM node:22-bookworm-slim AS build
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
ENV NODE_ENV=production
RUN npm run build

# ---- runtime: no compiler, just the app
FROM node:22-bookworm-slim AS runtime
WORKDIR /opt/app
ENV NODE_ENV=production

COPY --from=build /opt/app ./

# Uploads live here when Cloudinary is not configured; mount a volume on it.
RUN mkdir -p public/uploads && chown -R node:node /opt/app
USER node

EXPOSE 1337
CMD ["npm", "run", "start"]
