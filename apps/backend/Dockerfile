# Base
FROM node:20-alpine AS base
RUN apk add --no-cache openssl
RUN npm install -g pnpm@10.34.3
WORKDIR /workspace

# Keep dependency installation cacheable and use the monorepo lockfile.
COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/frontend/package.json ./apps/frontend/package.json
RUN pnpm install --filter @attendance/backend --frozen-lockfile

COPY apps/backend ./apps/backend
WORKDIR /workspace/apps/backend
RUN pnpm prisma generate

# Development (hot reload via ts-node-dev)
FROM base AS development
EXPOSE 4000
CMD ["pnpm", "dev"]

# Build
FROM base AS builder
RUN pnpm build
RUN pnpm --filter @attendance/backend deploy --legacy --prod /prod/backend
RUN cd /prod/backend && /workspace/apps/backend/node_modules/.bin/prisma generate --schema prisma/schema.prisma

# Production
FROM node:20-alpine AS production
RUN apk add --no-cache openssl
WORKDIR /app
COPY --chown=node:node --from=builder /prod/backend ./
USER node
EXPOSE 4000
CMD ["node", "dist/index.js"]
