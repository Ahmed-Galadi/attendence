# Base
FROM node:20-alpine AS base
RUN npm install -g pnpm@10.34.3
WORKDIR /workspace

# Keep dependency installation cacheable and use the monorepo lockfile.
COPY pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/frontend/package.json ./apps/frontend/package.json
RUN pnpm install --filter @attendance/frontend --frozen-lockfile

COPY apps/frontend ./apps/frontend
WORKDIR /workspace/apps/frontend

# Development (Next.js dev server)
FROM base AS development
EXPOSE 3000
CMD ["pnpm", "dev"]

# Build
FROM base AS builder
ENV NODE_ENV=production
RUN mkdir -p public && pnpm build

# Production
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY --chown=node:node --from=builder /workspace/apps/frontend/.next/standalone ./
COPY --chown=node:node --from=builder /workspace/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --chown=node:node --from=builder /workspace/apps/frontend/public ./apps/frontend/public
USER node
EXPOSE 3000
CMD ["node", "apps/frontend/server.js"]
