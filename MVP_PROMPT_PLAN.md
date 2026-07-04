# Employee Attendance & Management Platform — MVP Agent Build Prompt

> **Instructions for the executing agent:**
> Read this entire document before writing a single file. Every section is a hard requirement. Build everything in order: infrastructure → backend → frontend → integration. Do not skip, stub, or leave TODOs. Every file listed must exist and be fully implemented when you finish. If you are uncertain about a detail, re-read the relevant section — the answer is here.

---

## 0. Project Overview

You are building a **multi-brand, role-based employee attendance and management platform**. The system supports three tiers of users across isolated brand units, with real-time chat, attendance tracking, leave management, and a global admin layer.

| Dimension | Decision |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL 16 via Prisma ORM |
| Auth | JWT — short-lived access tokens + long-lived refresh tokens (HTTP-only cookie) |
| Real-time | Socket.io (backend) + socket.io-client (frontend) |
| Containerisation | Docker + Docker Compose |
| Orchestration | Makefile (`make up-dev`, `make down`, `make clean`) |
| Package manager | pnpm (workspaces monorepo) |

---

## 1. Repository Layout

Create the following top-level monorepo structure **exactly**:

```
attendance-platform/
├── Makefile
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
├── apps/
│   ├── backend/
│   │   ├── Dockerfile
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── index.ts
│   │       ├── app.ts
│   │       ├── config/
│   │       │   └── env.ts
│   │       ├── routes/
│   │       │   ├── index.ts
│   │       │   ├── auth.routes.ts
│   │       │   ├── user.routes.ts
│   │       │   ├── brand.routes.ts
│   │       │   ├── attendance.routes.ts
│   │       │   ├── leave.routes.ts
│   │       │   └── chat.routes.ts
│   │       ├── controllers/
│   │       │   ├── auth.controller.ts
│   │       │   ├── user.controller.ts
│   │       │   ├── brand.controller.ts
│   │       │   ├── attendance.controller.ts
│   │       │   ├── leave.controller.ts
│   │       │   └── chat.controller.ts
│   │       ├── services/
│   │       │   ├── auth.service.ts
│   │       │   ├── user.service.ts
│   │       │   ├── brand.service.ts
│   │       │   ├── attendance.service.ts
│   │       │   ├── leave.service.ts
│   │       │   └── chat.service.ts
│   │       ├── middlewares/
│   │       │   ├── authenticate.ts
│   │       │   ├── authorize.ts
│   │       │   ├── validate.ts
│   │       │   ├── errorHandler.ts
│   │       │   └── rateLimiter.ts
│   │       ├── validators/
│   │       │   ├── auth.validator.ts
│   │       │   ├── user.validator.ts
│   │       │   ├── attendance.validator.ts
│   │       │   └── leave.validator.ts
│   │       ├── socket/
│   │       │   ├── index.ts
│   │       │   └── handlers/
│   │       │       ├── chat.handler.ts
│   │       │       └── presence.handler.ts
│   │       ├── lib/
│   │       │   ├── prisma.ts
│   │       │   ├── jwt.ts
│   │       │   └── logger.ts
│   │       └── types/
│   │           └── express.d.ts
│   └── frontend/
│       ├── Dockerfile
│       ├── .env.example
│       ├── package.json
│       ├── tsconfig.json
│       ├── tailwind.config.ts
│       ├── next.config.ts
│       └── src/
│           ├── app/
│           │   ├── layout.tsx
│           │   ├── page.tsx
│           │   ├── (auth)/
│           │   │   └── login/
│           │   │       └── page.tsx
│           │   └── (dashboard)/
│           │       ├── layout.tsx
│           │       ├── page.tsx
│           │       ├── attendance/
│           │       │   └── page.tsx
│           │       ├── leave/
│           │       │   └── page.tsx
│           │       ├── chat/
│           │       │   └── page.tsx
│           │       ├── users/
│           │       │   └── page.tsx
│           │       └── brands/
│           │           └── page.tsx
│           ├── components/
│           │   ├── ui/
│           │   │   ├── Button.tsx
│           │   │   ├── Input.tsx
│           │   │   ├── Badge.tsx
│           │   │   ├── Card.tsx
│           │   │   ├── Modal.tsx
│           │   │   └── Table.tsx
│           │   ├── layout/
│           │   │   ├── Sidebar.tsx
│           │   │   ├── Header.tsx
│           │   │   └── DashboardShell.tsx
│           │   ├── attendance/
│           │   │   ├── AttendanceButton.tsx
│           │   │   └── AttendanceHistory.tsx
│           │   ├── leave/
│           │   │   ├── LeaveRequestForm.tsx
│           │   │   └── LeaveRequestList.tsx
│           │   └── chat/
│           │       ├── ChatRoom.tsx
│           │       ├── MessageBubble.tsx
│           │       └── DirectMessage.tsx
│           ├── hooks/
│           │   ├── useAuth.ts
│           │   ├── useSocket.ts
│           │   └── useToast.ts
│           ├── lib/
│           │   ├── api.ts
│           │   └── socket.ts
│           ├── store/
│           │   ├── authStore.ts
│           │   └── chatStore.ts
│           └── types/
│               └── index.ts
└── pnpm-workspace.yaml
```

---

## 2. Root-Level Files

### `pnpm-workspace.yaml`
```yaml
packages:
  - 'apps/*'
```

### `.gitignore`
```
node_modules/
.env
dist/
.next/
*.log
.DS_Store
postgres_data/
```

### `.env.example` (root — used by Docker Compose)
```env
# Database
POSTGRES_USER=attendance_user
POSTGRES_PASSWORD=attendance_pass
POSTGRES_DB=attendance_db
POSTGRES_PORT=5432

# Backend
BACKEND_PORT=4000
JWT_ACCESS_SECRET=change_me_access_secret_32chars_min
JWT_REFRESH_SECRET=change_me_refresh_secret_32chars_min
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=12
NODE_ENV=development

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

---

## 3. Makefile

Create this file at the project root. It must work on Linux and macOS.

```makefile
# ============================================================
#  Attendance Platform — Makefile
# ============================================================
.PHONY: up-dev down clean logs ps shell-backend shell-db migrate seed

# Copy .env if it doesn't exist yet
.env:
	cp .env.example .env
	@echo ".env created from .env.example — review it before starting."

## Start all services in development mode (with hot-reload)
up-dev: .env
	docker compose up --build -d
	@echo ""
	@echo "  Services running:"
	@echo "    Frontend  →  http://localhost:3000"
	@echo "    Backend   →  http://localhost:4000"
	@echo "    DB        →  localhost:5432"
	@echo ""
	@echo "  Run 'make logs' to follow logs."

## Stop all containers (data is preserved)
down:
	docker compose down

## Stop containers AND remove volumes, images, orphans — full reset
clean:
	docker compose down --volumes --rmi local --remove-orphans
	@echo "Everything removed. Run 'make up-dev' to start fresh."

## Follow logs for all services (Ctrl-C to exit)
logs:
	docker compose logs -f

## Show running containers
ps:
	docker compose ps

## Open a shell inside the backend container
shell-backend:
	docker compose exec backend sh

## Open a psql shell inside the database container
shell-db:
	docker compose exec db psql -U $${POSTGRES_USER} -d $${POSTGRES_DB}

## Run Prisma migrations inside the running backend container
migrate:
	docker compose exec backend pnpm prisma migrate dev

## Run the database seed inside the running backend container
seed:
	docker compose exec backend pnpm prisma db seed
```

---

## 4. `docker-compose.yml`

```yaml
version: '3.9'

services:

  # ── PostgreSQL ─────────────────────────────────────────────
  db:
    image: postgres:16-alpine
    container_name: attendance_db
    restart: unless-stopped
    env_file: .env
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 10

  # ── Express Backend ────────────────────────────────────────
  backend:
    build:
      context: ./apps/backend
      dockerfile: Dockerfile
      target: development
    container_name: attendance_backend
    restart: unless-stopped
    env_file: .env
    environment:
      DATABASE_URL: postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}
      PORT: ${BACKEND_PORT:-4000}
      JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
      JWT_ACCESS_EXPIRES_IN: ${JWT_ACCESS_EXPIRES_IN}
      JWT_REFRESH_EXPIRES_IN: ${JWT_REFRESH_EXPIRES_IN}
      BCRYPT_ROUNDS: ${BCRYPT_ROUNDS:-12}
      NODE_ENV: development
    volumes:
      - ./apps/backend:/app
      - /app/node_modules
    ports:
      - "${BACKEND_PORT:-4000}:4000"
    depends_on:
      db:
        condition: service_healthy
    command: sh -c "pnpm prisma migrate deploy && pnpm prisma db seed && pnpm dev"

  # ── Next.js Frontend ───────────────────────────────────────
  frontend:
    build:
      context: ./apps/frontend
      dockerfile: Dockerfile
      target: development
    container_name: attendance_frontend
    restart: unless-stopped
    env_file: .env
    environment:
      NEXT_PUBLIC_API_URL: ${NEXT_PUBLIC_API_URL}
      NEXT_PUBLIC_SOCKET_URL: ${NEXT_PUBLIC_SOCKET_URL}
    volumes:
      - ./apps/frontend:/app
      - /app/node_modules
      - /app/.next
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  postgres_data:
    driver: local
```

---

## 5. Backend — Dockerfile

Path: `apps/backend/Dockerfile`

```dockerfile
# ── Base ──────────────────────────────────────────────────────
FROM node:20-alpine AS base
RUN npm install -g pnpm
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile
COPY . .

# ── Development (hot-reload via ts-node-dev) ──────────────────
FROM base AS development
EXPOSE 4000
CMD ["pnpm", "dev"]

# ── Build ─────────────────────────────────────────────────────
FROM base AS builder
RUN pnpm build

# ── Production ────────────────────────────────────────────────
FROM node:20-alpine AS production
RUN npm install -g pnpm
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./
COPY --from=builder /app/prisma ./prisma
RUN pnpm install --prod --frozen-lockfile
EXPOSE 4000
CMD ["node", "dist/index.js"]
```

---

## 6. Frontend — Dockerfile

Path: `apps/frontend/Dockerfile`

```dockerfile
# ── Base ──────────────────────────────────────────────────────
FROM node:20-alpine AS base
RUN npm install -g pnpm
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile
COPY . .

# ── Development (Next.js dev server) ─────────────────────────
FROM base AS development
EXPOSE 3000
CMD ["pnpm", "dev"]

# ── Build ─────────────────────────────────────────────────────
FROM base AS builder
ENV NODE_ENV=production
RUN pnpm build

# ── Production ────────────────────────────────────────────────
FROM node:20-alpine AS production
RUN npm install -g pnpm
WORKDIR /app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

---

## 7. Backend — `package.json`

Path: `apps/backend/package.json`

```json
{
  "name": "@attendance/backend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "prisma": "prisma"
  },
  "dependencies": {
    "@prisma/client": "^5.14.0",
    "bcryptjs": "^2.4.3",
    "cookie-parser": "^1.4.6",
    "cors": "^2.8.5",
    "express": "^4.19.2",
    "express-rate-limit": "^7.3.1",
    "helmet": "^7.1.0",
    "jsonwebtoken": "^9.0.2",
    "morgan": "^1.10.0",
    "socket.io": "^4.7.5",
    "winston": "^3.13.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cookie-parser": "^1.4.7",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/morgan": "^1.9.9",
    "@types/node": "^20.14.2",
    "prisma": "^5.14.0",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.5"
  },
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  }
}
```

---

## 8. Backend — `tsconfig.json`

Path: `apps/backend/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## 9. Prisma Schema

Path: `apps/backend/prisma/schema.prisma`

This is the single source of truth for the entire data model. Implement it exactly.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── Enums ────────────────────────────────────────────────────

enum Role {
  TIER1_GLOBAL_ADMIN
  TIER2_BRAND_MANAGER
  TIER3_EMPLOYEE
}

enum LeaveStatus {
  PENDING
  APPROVED
  REJECTED
}

enum LeaveType {
  VACATION
  SICK
  PERSONAL
  UNPAID
}

enum AttendanceStatus {
  PRESENT
  LATE
  ABSENT
}

enum ChatRoomType {
  ANNOUNCEMENT
  GENERAL
  DIRECT
}

enum MessageStatus {
  SENT
  DELIVERED
  READ
}

// ─── Brand ────────────────────────────────────────────────────

model Brand {
  id          String   @id @default(cuid())
  name        String   @unique
  description String?
  logoUrl     String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  users        User[]
  chatRooms    ChatRoom[]
  leaveRequests LeaveRequest[]
}

// ─── User ─────────────────────────────────────────────────────

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  firstName    String
  lastName     String
  role         Role     @default(TIER3_EMPLOYEE)
  jobTitle     String?
  avatarUrl    String?
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  brandId String?
  brand   Brand?  @relation(fields: [brandId], references: [id])

  refreshTokens  RefreshToken[]
  attendance     AttendanceRecord[]
  leaveRequests  LeaveRequest[]    @relation("EmployeeLeaveRequests")
  reviewedLeaves LeaveRequest[]    @relation("ReviewerLeaveRequests")
  sentMessages   Message[]
  chatRoomMembers ChatRoomMember[]
}

// ─── Refresh Tokens ──────────────────────────────────────────

model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())
  revokedAt DateTime?

  @@index([userId])
}

// ─── Attendance ──────────────────────────────────────────────

model AttendanceRecord {
  id        String           @id @default(cuid())
  userId    String
  user      User             @relation(fields: [userId], references: [id])
  date      DateTime         @db.Date
  checkIn   DateTime?
  checkOut  DateTime?
  status    AttendanceStatus @default(PRESENT)
  note      String?
  createdAt DateTime         @default(now())
  updatedAt DateTime         @updatedAt

  @@unique([userId, date])
  @@index([userId])
  @@index([date])
}

// ─── Leave Requests ──────────────────────────────────────────

model LeaveRequest {
  id          String      @id @default(cuid())
  userId      String
  user        User        @relation("EmployeeLeaveRequests", fields: [userId], references: [id])
  brandId     String
  brand       Brand       @relation(fields: [brandId], references: [id])
  type        LeaveType
  status      LeaveStatus @default(PENDING)
  startDate   DateTime    @db.Date
  endDate     DateTime    @db.Date
  reason      String
  reviewNote  String?
  reviewedBy  String?
  reviewer    User?       @relation("ReviewerLeaveRequests", fields: [reviewedBy], references: [id])
  reviewedAt  DateTime?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@index([userId])
  @@index([brandId])
  @@index([status])
}

// ─── Chat ────────────────────────────────────────────────────

model ChatRoom {
  id        String       @id @default(cuid())
  name      String
  type      ChatRoomType
  isDefault Boolean      @default(false)
  brandId   String?
  brand     Brand?       @relation(fields: [brandId], references: [id])
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt

  messages Message[]
  members  ChatRoomMember[]

  @@index([brandId])
}

model ChatRoomMember {
  id         String    @id @default(cuid())
  chatRoomId String
  chatRoom   ChatRoom  @relation(fields: [chatRoomId], references: [id], onDelete: Cascade)
  userId     String
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  joinedAt   DateTime  @default(now())
  lastReadAt DateTime?

  @@unique([chatRoomId, userId])
}

model Message {
  id         String        @id @default(cuid())
  content    String
  chatRoomId String
  chatRoom   ChatRoom      @relation(fields: [chatRoomId], references: [id])
  senderId   String
  sender     User          @relation(fields: [senderId], references: [id])
  status     MessageStatus @default(SENT)
  editedAt   DateTime?
  deletedAt  DateTime?
  createdAt  DateTime      @default(now())

  @@index([chatRoomId])
  @@index([senderId])
}
```

---

## 10. Prisma Seed

Path: `apps/backend/prisma/seed.ts`

This seed creates all the data needed to test every feature. Implement it fully.

```typescript
import { PrismaClient, Role, ChatRoomType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ── Brands ────────────────────────────────────────────────
  const brandAlpha = await prisma.brand.upsert({
    where: { name: 'Alpha Corp' },
    update: {},
    create: { name: 'Alpha Corp', description: 'Main operations brand' },
  });

  const brandBeta = await prisma.brand.upsert({
    where: { name: 'Beta Studios' },
    update: {},
    create: { name: 'Beta Studios', description: 'Creative and design brand' },
  });

  // ── Hash helper ───────────────────────────────────────────
  const hash = (p: string) => bcrypt.hash(p, 12);

  // ── Tier 1 — Global Admin ─────────────────────────────────
  await prisma.user.upsert({
    where: { email: 'admin@platform.dev' },
    update: {},
    create: {
      email: 'admin@platform.dev',
      passwordHash: await hash('Admin1234!'),
      firstName: 'Global',
      lastName: 'Admin',
      role: Role.TIER1_GLOBAL_ADMIN,
      jobTitle: 'Platform Administrator',
    },
  });

  // ── Tier 2 — Brand Managers ───────────────────────────────
  const managerAlpha = await prisma.user.upsert({
    where: { email: 'manager@alpha.dev' },
    update: {},
    create: {
      email: 'manager@alpha.dev',
      passwordHash: await hash('Manager1234!'),
      firstName: 'Sarah',
      lastName: 'Mitchell',
      role: Role.TIER2_BRAND_MANAGER,
      jobTitle: 'Head of HR',
      brandId: brandAlpha.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'manager@beta.dev' },
    update: {},
    create: {
      email: 'manager@beta.dev',
      passwordHash: await hash('Manager1234!'),
      firstName: 'James',
      lastName: 'Porter',
      role: Role.TIER2_BRAND_MANAGER,
      jobTitle: 'Brand Manager',
      brandId: brandBeta.id,
    },
  });

  // ── Tier 3 — Standard Employees ──────────────────────────
  const emp1 = await prisma.user.upsert({
    where: { email: 'alice@alpha.dev' },
    update: {},
    create: {
      email: 'alice@alpha.dev',
      passwordHash: await hash('Employee1234!'),
      firstName: 'Alice',
      lastName: 'Johnson',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Software Developer',
      brandId: brandAlpha.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'bob@alpha.dev' },
    update: {},
    create: {
      email: 'bob@alpha.dev',
      passwordHash: await hash('Employee1234!'),
      firstName: 'Bob',
      lastName: 'Chen',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'Sales Representative',
      brandId: brandAlpha.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'carol@beta.dev' },
    update: {},
    create: {
      email: 'carol@beta.dev',
      passwordHash: await hash('Employee1234!'),
      firstName: 'Carol',
      lastName: 'Davis',
      role: Role.TIER3_EMPLOYEE,
      jobTitle: 'UI Designer',
      brandId: brandBeta.id,
    },
  });

  // ── Default chat rooms for Alpha Corp ─────────────────────
  const alphaAnnouncements = await prisma.chatRoom.upsert({
    where: { id: `announce-${brandAlpha.id}` },
    update: {},
    create: {
      id: `announce-${brandAlpha.id}`,
      name: 'Announcements',
      type: ChatRoomType.ANNOUNCEMENT,
      isDefault: true,
      brandId: brandAlpha.id,
    },
  });

  const alphaGeneral = await prisma.chatRoom.upsert({
    where: { id: `general-${brandAlpha.id}` },
    update: {},
    create: {
      id: `general-${brandAlpha.id}`,
      name: 'General',
      type: ChatRoomType.GENERAL,
      isDefault: true,
      brandId: brandAlpha.id,
    },
  });

  // ── Default chat rooms for Beta Studios ───────────────────
  const betaAnnouncements = await prisma.chatRoom.upsert({
    where: { id: `announce-${brandBeta.id}` },
    update: {},
    create: {
      id: `announce-${brandBeta.id}`,
      name: 'Announcements',
      type: ChatRoomType.ANNOUNCEMENT,
      isDefault: true,
      brandId: brandBeta.id,
    },
  });

  await prisma.chatRoom.upsert({
    where: { id: `general-${brandBeta.id}` },
    update: {},
    create: {
      id: `general-${brandBeta.id}`,
      name: 'General',
      type: ChatRoomType.GENERAL,
      isDefault: true,
      brandId: brandBeta.id,
    },
  });

  // ── Add Alpha employees to Alpha rooms ────────────────────
  const alphaUsers = [managerAlpha, emp1];
  for (const room of [alphaAnnouncements, alphaGeneral]) {
    for (const user of alphaUsers) {
      await prisma.chatRoomMember.upsert({
        where: { chatRoomId_userId: { chatRoomId: room.id, userId: user.id } },
        update: {},
        create: { chatRoomId: room.id, userId: user.id },
      });
    }
  }

  // ── Sample welcome message ────────────────────────────────
  const existingMessage = await prisma.message.findFirst({
    where: { chatRoomId: alphaAnnouncements.id },
  });
  if (!existingMessage) {
    await prisma.message.create({
      data: {
        content: 'Welcome to Alpha Corp! This channel is for official announcements.',
        chatRoomId: alphaAnnouncements.id,
        senderId: managerAlpha.id,
      },
    });
  }

  console.log('Seed complete.');
  console.log('');
  console.log('Test accounts:');
  console.log('  Tier 1 Admin  →  admin@platform.dev   / Admin1234!');
  console.log('  Tier 2 Alpha  →  manager@alpha.dev    / Manager1234!');
  console.log('  Tier 2 Beta   →  manager@beta.dev     / Manager1234!');
  console.log('  Tier 3 Alpha  →  alice@alpha.dev      / Employee1234!');
  console.log('  Tier 3 Alpha  →  bob@alpha.dev        / Employee1234!');
  console.log('  Tier 3 Beta   →  carol@beta.dev       / Employee1234!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
```

---

## 11. Backend — Configuration

### `src/config/env.ts`
```typescript
const required = (key: string): string => {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env variable: ${key}`);
  return val;
};

export const config = {
  port: parseInt(process.env.PORT ?? '4000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isDev: process.env.NODE_ENV !== 'production',

  db: {
    url: required('DATABASE_URL'),
  },

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },

  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10),
  },
};
```

---

## 12. Backend — Library Files

### `src/lib/prisma.ts`
```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

### `src/lib/jwt.ts`
```typescript
import jwt, { JwtPayload } from 'jsonwebtoken';
import { config } from '../config/env';

export interface AccessTokenPayload {
  sub: string;       // userId
  email: string;
  role: string;
  brandId: string | null;
}

export interface RefreshTokenPayload {
  sub: string;       // userId
  tokenId: string;   // RefreshToken.id in DB — used for rotation
}

export const signAccessToken = (payload: AccessTokenPayload): string =>
  jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn as string,
  });

export const signRefreshToken = (payload: RefreshTokenPayload): string =>
  jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn as string,
  });

export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, config.jwt.accessSecret) as AccessTokenPayload;

export const verifyRefreshToken = (token: string): RefreshTokenPayload =>
  jwt.verify(token, config.jwt.refreshSecret) as RefreshTokenPayload;
```

### `src/lib/logger.ts`
```typescript
import winston from 'winston';
import { config } from '../config/env';

export const logger = winston.createLogger({
  level: config.isDev ? 'debug' : 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    config.isDev
      ? winston.format.combine(winston.format.colorize(), winston.format.simple())
      : winston.format.json()
  ),
  transports: [new winston.transports.Console()],
});
```

### `src/types/express.d.ts`
```typescript
import { AccessTokenPayload } from '../lib/jwt';

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}
```

---

## 13. Backend — Middlewares

### `src/middlewares/authenticate.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt';

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Access token required' });
    return;
  }

  const token = authHeader.slice(7);
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired access token' });
  }
};
```

### `src/middlewares/authorize.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';

// Pass one or more roles that are allowed to access the route
export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    if (!roles.includes(req.user.role as Role)) {
      res.status(403).json({ message: 'Insufficient permissions' });
      return;
    }

    next();
  };
```

### `src/middlewares/validate.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

export const validate =
  (schema: AnyZodObject) =>
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(422).json({
          message: 'Validation failed',
          errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
        });
      } else {
        next(err);
      }
    }
  };
```

### `src/middlewares/errorHandler.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ message: 'Internal server error' });
};
```

### `src/middlewares/rateLimiter.ts`
```typescript
import rateLimit from 'express-rate-limit';

// Strict limiter for auth endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  message: { message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API limiter
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 200,
  message: { message: 'Rate limit exceeded.' },
  standardHeaders: true,
  legacyHeaders: false,
});
```

---

## 14. Backend — Validators (Zod)

### `src/validators/auth.validator.ts`
```typescript
import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
  }),
});

export const refreshSchema = z.object({
  body: z.object({}).optional(),
  // refresh token comes from HTTP-only cookie, not body
});
```

### `src/validators/user.validator.ts`
```typescript
import { z } from 'zod';
import { Role } from '@prisma/client';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8).max(72),
    firstName: z.string().min(1).max(50),
    lastName: z.string().min(1).max(50),
    role: z.nativeEnum(Role).default(Role.TIER3_EMPLOYEE),
    jobTitle: z.string().optional(),
    brandId: z.string().cuid().optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
    jobTitle: z.string().optional(),
    brandId: z.string().cuid().nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const transferUserSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({ targetBrandId: z.string().cuid() }),
});
```

### `src/validators/attendance.validator.ts`
```typescript
import { z } from 'zod';

export const checkInSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
  }),
});

export const checkOutSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
  }),
});

export const attendanceQuerySchema = z.object({
  query: z.object({
    userId: z.string().cuid().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  }),
});
```

### `src/validators/leave.validator.ts`
```typescript
import { z } from 'zod';
import { LeaveType, LeaveStatus } from '@prisma/client';

export const createLeaveSchema = z.object({
  body: z.object({
    type: z.nativeEnum(LeaveType),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    reason: z.string().min(10).max(1000),
  }),
});

export const reviewLeaveSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    status: z.enum([LeaveStatus.APPROVED, LeaveStatus.REJECTED]),
    reviewNote: z.string().max(500).optional(),
  }),
});
```

---

## 15. Backend — Services

Services contain all business logic. Controllers call services; services call Prisma.

### `src/services/auth.service.ts`
```typescript
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { AppError } from '../middlewares/errorHandler';
import { config } from '../config/env';

export class AuthService {
  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true, email: true, passwordHash: true,
        role: true, brandId: true, isActive: true,
        firstName: true, lastName: true,
      },
    });

    if (!user || !user.isActive) {
      throw new AppError(401, 'Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AppError(401, 'Invalid credentials');

    // Issue tokens
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      brandId: user.brandId,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const dbRefresh = await prisma.refreshToken.create({
      data: { token: crypto.randomUUID(), userId: user.id, expiresAt },
    });

    const refreshToken = signRefreshToken({ sub: user.id, tokenId: dbRefresh.id });

    const { passwordHash: _, ...safeUser } = user;
    return { accessToken, refreshToken, user: safeUser };
  }

  async refresh(refreshToken: string) {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(401, 'Invalid refresh token');
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { id: payload.tokenId },
      include: { user: true },
    });

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt < new Date() ||
      !storedToken.user.isActive
    ) {
      throw new AppError(401, 'Refresh token invalid or expired');
    }

    // Rotate: revoke old, issue new
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + 7);

    const newDbRefresh = await prisma.refreshToken.create({
      data: { token: crypto.randomUUID(), userId: storedToken.userId, expiresAt: newExpiresAt },
    });

    const accessToken = signAccessToken({
      sub: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
      brandId: storedToken.user.brandId,
    });

    const newRefreshToken = signRefreshToken({
      sub: storedToken.userId,
      tokenId: newDbRefresh.id,
    });

    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken: string) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await prisma.refreshToken.updateMany({
        where: { id: payload.tokenId },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Silently ignore — token might already be invalid
    }
  }

  async logoutAll(userId: string) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

export const authService = new AuthService();
```

### `src/services/user.service.ts`
```typescript
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { config } from '../config/env';
import { Role } from '@prisma/client';

const userSelect = {
  id: true, email: true, firstName: true, lastName: true,
  role: true, jobTitle: true, avatarUrl: true, isActive: true,
  brandId: true, createdAt: true, updatedAt: true,
  brand: { select: { id: true, name: true } },
};

export class UserService {
  async findAll(callerRole: Role, callerBrandId: string | null) {
    // Tier 1 sees everyone; Tier 2 sees their brand; Tier 3 cannot list
    const where =
      callerRole === Role.TIER1_GLOBAL_ADMIN
        ? {}
        : { brandId: callerBrandId ?? undefined };

    return prisma.user.findMany({ where, select: userSelect, orderBy: { createdAt: 'desc' } });
  }

  async findById(id: string, callerRole: Role, callerBrandId: string | null) {
    const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) throw new AppError(404, 'User not found');

    if (
      callerRole !== Role.TIER1_GLOBAL_ADMIN &&
      callerRole !== Role.TIER2_BRAND_MANAGER &&
      user.brandId !== callerBrandId
    ) {
      throw new AppError(403, 'Access denied');
    }

    return user;
  }

  async create(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: Role;
    jobTitle?: string;
    brandId?: string;
  }) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError(409, 'Email already in use');

    const passwordHash = await bcrypt.hash(data.password, config.bcrypt.rounds);
    return prisma.user.create({
      data: { ...data, password: undefined, passwordHash },
      select: userSelect,
    });
  }

  async update(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      jobTitle?: string;
      brandId?: string | null;
      isActive?: boolean;
    },
    callerRole: Role
  ) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError(404, 'User not found');

    // Only Tier 1 can change brandId directly
    if (data.brandId !== undefined && callerRole !== Role.TIER1_GLOBAL_ADMIN) {
      throw new AppError(403, 'Only global admins can directly change brand assignment');
    }

    return prisma.user.update({ where: { id }, data, select: userSelect });
  }

  async transferBrand(userId: string, targetBrandId: string, callerRole: Role) {
    if (
      callerRole !== Role.TIER1_GLOBAL_ADMIN &&
      callerRole !== Role.TIER2_BRAND_MANAGER
    ) {
      throw new AppError(403, 'Insufficient permissions to transfer employees');
    }

    const brand = await prisma.brand.findUnique({ where: { id: targetBrandId } });
    if (!brand) throw new AppError(404, 'Target brand not found');

    return prisma.user.update({
      where: { id: userId },
      data: { brandId: targetBrandId },
      select: userSelect,
    });
  }
}

export const userService = new UserService();
```

### `src/services/attendance.service.ts`
```typescript
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { AttendanceStatus, Role } from '@prisma/client';

export class AttendanceService {
  async checkIn(userId: string, note?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (existing?.checkIn) {
      throw new AppError(409, 'Already checked in today');
    }

    const now = new Date();
    const lateThreshold = new Date(today);
    lateThreshold.setHours(9, 30, 0, 0); // 9:30 AM is "late"

    const status = now > lateThreshold ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

    return prisma.attendanceRecord.upsert({
      where: { userId_date: { userId, date: today } },
      create: { userId, date: today, checkIn: now, status, note },
      update: { checkIn: now, status, note },
    });
  }

  async checkOut(userId: string, note?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const record = await prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (!record?.checkIn) throw new AppError(400, 'You must check in before checking out');
    if (record.checkOut) throw new AppError(409, 'Already checked out today');

    return prisma.attendanceRecord.update({
      where: { userId_date: { userId, date: today } },
      data: { checkOut: new Date(), note: note ?? record.note },
    });
  }

  async getHistory(
    callerId: string,
    callerRole: Role,
    callerBrandId: string | null,
    filters: {
      userId?: string;
      startDate?: Date;
      endDate?: Date;
      page: number;
      limit: number;
    }
  ) {
    const { userId, startDate, endDate, page, limit } = filters;

    // Permission check
    if (callerRole === Role.TIER3_EMPLOYEE && userId && userId !== callerId) {
      throw new AppError(403, 'You can only view your own attendance');
    }

    // Build where clause
    const where: Record<string, unknown> = {};

    if (callerRole === Role.TIER3_EMPLOYEE) {
      where.userId = callerId;
    } else if (callerRole === Role.TIER2_BRAND_MANAGER) {
      where.user = { brandId: callerBrandId };
      if (userId) where.userId = userId;
    } else {
      // TIER1 — sees everything
      if (userId) where.userId = userId;
    }

    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const [total, records] = await Promise.all([
      prisma.attendanceRecord.count({ where: where as Parameters<typeof prisma.attendanceRecord.count>[0]['where'] }),
      prisma.attendanceRecord.findMany({
        where: where as Parameters<typeof prisma.attendanceRecord.findMany>[0]['where'],
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { records, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getTodayStatus(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return prisma.attendanceRecord.findUnique({
      where: { userId_date: { userId, date: today } },
    });
  }
}

export const attendanceService = new AttendanceService();
```

### `src/services/leave.service.ts`
```typescript
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { LeaveStatus, LeaveType, Role } from '@prisma/client';

export class LeaveService {
  async create(
    userId: string,
    brandId: string,
    data: { type: LeaveType; startDate: Date; endDate: Date; reason: string }
  ) {
    if (data.endDate < data.startDate) {
      throw new AppError(400, 'End date cannot be before start date');
    }

    return prisma.leaveRequest.create({
      data: { userId, brandId, ...data },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  async findAll(
    callerRole: Role,
    callerId: string,
    callerBrandId: string | null,
    status?: LeaveStatus
  ) {
    const where: Record<string, unknown> = {};

    if (callerRole === Role.TIER3_EMPLOYEE) {
      where.userId = callerId;
    } else if (callerRole === Role.TIER2_BRAND_MANAGER) {
      where.brandId = callerBrandId;
    }
    // TIER1 sees all

    if (status) where.status = status;

    return prisma.leaveRequest.findMany({
      where: where as Parameters<typeof prisma.leaveRequest.findMany>[0]['where'],
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        reviewer: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async review(
    leaveId: string,
    reviewerId: string,
    callerRole: Role,
    callerBrandId: string | null,
    decision: { status: LeaveStatus.APPROVED | LeaveStatus.REJECTED; reviewNote?: string }
  ) {
    const leave = await prisma.leaveRequest.findUnique({ where: { id: leaveId } });
    if (!leave) throw new AppError(404, 'Leave request not found');

    // Brand managers cannot review their own requests
    if (leave.userId === reviewerId) {
      throw new AppError(403, 'You cannot review your own leave request');
    }

    // Brand manager can only review within their brand
    if (
      callerRole === Role.TIER2_BRAND_MANAGER &&
      leave.brandId !== callerBrandId
    ) {
      throw new AppError(403, 'Cannot review leave requests from other brands');
    }

    if (leave.status !== LeaveStatus.PENDING) {
      throw new AppError(409, `Leave request is already ${leave.status.toLowerCase()}`);
    }

    return prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: decision.status,
        reviewNote: decision.reviewNote,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        reviewer: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }
}

export const leaveService = new LeaveService();
```

### `src/services/brand.service.ts`
```typescript
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';

export class BrandService {
  async findAll() {
    return prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { users: true } } },
    });
  }

  async findById(id: string) {
    const brand = await prisma.brand.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });
    if (!brand) throw new AppError(404, 'Brand not found');
    return brand;
  }

  async create(data: { name: string; description?: string }) {
    const existing = await prisma.brand.findUnique({ where: { name: data.name } });
    if (existing) throw new AppError(409, 'Brand name already exists');

    // Create brand with default chat rooms
    const brand = await prisma.brand.create({ data });

    await prisma.chatRoom.createMany({
      data: [
        { name: 'Announcements', type: 'ANNOUNCEMENT', isDefault: true, brandId: brand.id, id: `announce-${brand.id}` },
        { name: 'General', type: 'GENERAL', isDefault: true, brandId: brand.id, id: `general-${brand.id}` },
      ],
    });

    return brand;
  }

  async update(id: string, data: { name?: string; description?: string; isActive?: boolean }) {
    const brand = await prisma.brand.findUnique({ where: { id } });
    if (!brand) throw new AppError(404, 'Brand not found');
    return prisma.brand.update({ where: { id }, data });
  }
}

export const brandService = new BrandService();
```

### `src/services/chat.service.ts`
```typescript
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { Role, ChatRoomType } from '@prisma/client';

export class ChatService {
  async getRoomsForUser(userId: string, brandId: string | null) {
    return prisma.chatRoom.findMany({
      where: { brandId: brandId ?? undefined },
      include: {
        _count: { select: { messages: true } },
        members: { where: { userId }, select: { lastReadAt: true } },
      },
    });
  }

  async getMessages(roomId: string, userId: string, page = 1, limit = 50) {
    // Verify user is a member or is Tier 1
    const membership = await prisma.chatRoomMember.findUnique({
      where: { chatRoomId_userId: { chatRoomId: roomId, userId } },
    });
    if (!membership) throw new AppError(403, 'You are not a member of this room');

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { chatRoomId: roomId, deletedAt: null } }),
      prisma.message.findMany({
        where: { chatRoomId: roomId, deletedAt: null },
        include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return { messages: messages.reverse(), total, page, limit };
  }

  async sendMessage(roomId: string, senderId: string, content: string, callerRole: Role) {
    const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
    if (!room) throw new AppError(404, 'Room not found');

    // Announcements room: only Tier 2+ can post
    if (
      room.type === ChatRoomType.ANNOUNCEMENT &&
      callerRole === Role.TIER3_EMPLOYEE
    ) {
      throw new AppError(403, 'Only managers can post in Announcements');
    }

    const membership = await prisma.chatRoomMember.findUnique({
      where: { chatRoomId_userId: { chatRoomId: roomId, userId: senderId } },
    });
    if (!membership && callerRole !== Role.TIER1_GLOBAL_ADMIN) {
      throw new AppError(403, 'You are not a member of this room');
    }

    return prisma.message.create({
      data: { content, chatRoomId: roomId, senderId },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
  }

  async createDirectRoom(user1Id: string, user2Id: string) {
    // Check both users are in same brand
    const [u1, u2] = await Promise.all([
      prisma.user.findUnique({ where: { id: user1Id }, select: { brandId: true } }),
      prisma.user.findUnique({ where: { id: user2Id }, select: { brandId: true } }),
    ]);
    if (!u1 || !u2) throw new AppError(404, 'User not found');
    if (u1.brandId !== u2.brandId) throw new AppError(403, 'Cannot DM users from other brands');

    // Find or create DM room
    const existing = await prisma.chatRoom.findFirst({
      where: {
        type: ChatRoomType.DIRECT,
        members: { every: { userId: { in: [user1Id, user2Id] } } },
        AND: [
          { members: { some: { userId: user1Id } } },
          { members: { some: { userId: user2Id } } },
        ],
      },
    });

    if (existing) return existing;

    return prisma.chatRoom.create({
      data: {
        name: `dm-${user1Id}-${user2Id}`,
        type: ChatRoomType.DIRECT,
        members: { create: [{ userId: user1Id }, { userId: user2Id }] },
      },
    });
  }
}

export const chatService = new ChatService();
```

---

## 16. Backend — Controllers

Controllers parse HTTP layer, call services, and return responses. No business logic here.

### `src/controllers/auth.controller.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { config } from '../config/env';

const COOKIE_NAME = 'refresh_token';
const cookieOptions = {
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const authController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const { accessToken, refreshToken, user } = await authService.login(email, password);
      res.cookie(COOKIE_NAME, refreshToken, cookieOptions);
      res.json({ accessToken, user });
    } catch (err) { next(err); }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.[COOKIE_NAME];
      if (!token) return res.status(401).json({ message: 'No refresh token' });
      const { accessToken, refreshToken } = await authService.refresh(token);
      res.cookie(COOKIE_NAME, refreshToken, cookieOptions);
      res.json({ accessToken });
    } catch (err) { next(err); }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.[COOKIE_NAME];
      if (token) await authService.logout(token);
      res.clearCookie(COOKIE_NAME);
      res.json({ message: 'Logged out' });
    } catch (err) { next(err); }
  },

  async logoutAll(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logoutAll(req.user!.sub);
      res.clearCookie(COOKIE_NAME);
      res.json({ message: 'All sessions terminated' });
    } catch (err) { next(err); }
  },

  me(req: Request, res: Response) {
    res.json({ user: req.user });
  },
};
```

### `src/controllers/user.controller.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service';
import { Role } from '@prisma/client';

export const userController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const users = await userService.findAll(
        req.user!.role as Role, req.user!.brandId
      );
      res.json(users);
    } catch (err) { next(err); }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.findById(
        req.params.id, req.user!.role as Role, req.user!.brandId
      );
      res.json(user);
    } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.create(req.body);
      res.status(201).json(user);
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.update(
        req.params.id, req.body, req.user!.role as Role
      );
      res.json(user);
    } catch (err) { next(err); }
  },

  async transfer(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.transferBrand(
        req.params.id, req.body.targetBrandId, req.user!.role as Role
      );
      res.json(user);
    } catch (err) { next(err); }
  },
};
```

### `src/controllers/attendance.controller.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { attendanceService } from '../services/attendance.service';
import { Role } from '@prisma/client';

export const attendanceController = {
  async checkIn(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkIn(req.user!.sub, req.body.note);
      res.status(201).json(record);
    } catch (err) { next(err); }
  },

  async checkOut(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkOut(req.user!.sub, req.body.note);
      res.json(record);
    } catch (err) { next(err); }
  },

  async history(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, startDate, endDate, page = '1', limit = '30' } = req.query as Record<string, string>;
      const data = await attendanceService.getHistory(
        req.user!.sub,
        req.user!.role as Role,
        req.user!.brandId,
        {
          userId,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
        }
      );
      res.json(data);
    } catch (err) { next(err); }
  },

  async today(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.getTodayStatus(req.user!.sub);
      res.json(record ?? { checkedIn: false });
    } catch (err) { next(err); }
  },
};
```

### `src/controllers/leave.controller.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { leaveService } from '../services/leave.service';
import { LeaveStatus, Role } from '@prisma/client';

export const leaveController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user!.brandId) {
        return res.status(400).json({ message: 'User has no brand assigned' });
      }
      const leave = await leaveService.create(req.user!.sub, req.user!.brandId, {
        ...req.body,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
      });
      res.status(201).json(leave);
    } catch (err) { next(err); }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as LeaveStatus | undefined;
      const leaves = await leaveService.findAll(
        req.user!.role as Role, req.user!.sub, req.user!.brandId, status
      );
      res.json(leaves);
    } catch (err) { next(err); }
  },

  async review(req: Request, res: Response, next: NextFunction) {
    try {
      const leave = await leaveService.review(
        req.params.id,
        req.user!.sub,
        req.user!.role as Role,
        req.user!.brandId,
        { status: req.body.status, reviewNote: req.body.reviewNote }
      );
      res.json(leave);
    } catch (err) { next(err); }
  },
};
```

### `src/controllers/brand.controller.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { brandService } from '../services/brand.service';

export const brandController = {
  async list(_req: Request, res: Response, next: NextFunction) {
    try { res.json(await brandService.findAll()); } catch (err) { next(err); }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try { res.json(await brandService.findById(req.params.id)); } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try { res.status(201).json(await brandService.create(req.body)); } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try { res.json(await brandService.update(req.params.id, req.body)); } catch (err) { next(err); }
  },
};
```

### `src/controllers/chat.controller.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import { chatService } from '../services/chat.service';
import { Role } from '@prisma/client';

export const chatController = {
  async rooms(req: Request, res: Response, next: NextFunction) {
    try {
      const rooms = await chatService.getRoomsForUser(req.user!.sub, req.user!.brandId);
      res.json(rooms);
    } catch (err) { next(err); }
  },

  async messages(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string ?? '1', 10);
      const limit = parseInt(req.query.limit as string ?? '50', 10);
      const data = await chatService.getMessages(req.params.roomId, req.user!.sub, page, limit);
      res.json(data);
    } catch (err) { next(err); }
  },

  async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const message = await chatService.sendMessage(
        req.params.roomId, req.user!.sub, req.body.content, req.user!.role as Role
      );
      res.status(201).json(message);
    } catch (err) { next(err); }
  },

  async createDM(req: Request, res: Response, next: NextFunction) {
    try {
      const room = await chatService.createDirectRoom(req.user!.sub, req.body.targetUserId);
      res.status(201).json(room);
    } catch (err) { next(err); }
  },
};
```

---

## 17. Backend — Routes

### `src/routes/auth.routes.ts`
```typescript
import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import { loginSchema } from '../validators/auth.validator';
import { authLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/me', authenticate, authController.me);

export default router;
```

### `src/routes/user.routes.ts`
```typescript
import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createUserSchema, updateUserSchema, transferUserSchema } from '../validators/user.validator';
import { Role } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), userController.list);
router.get('/:id', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), userController.getById);
router.post('/', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), validate(createUserSchema), userController.create);
router.patch('/:id', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), validate(updateUserSchema), userController.update);
router.post('/:id/transfer', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), validate(transferUserSchema), userController.transfer);

export default router;
```

### `src/routes/brand.routes.ts`
```typescript
import { Router } from 'express';
import { brandController } from '../controllers/brand.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { Role } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', brandController.list);
router.get('/:id', brandController.getById);
router.post('/', authorize(Role.TIER1_GLOBAL_ADMIN), brandController.create);
router.patch('/:id', authorize(Role.TIER1_GLOBAL_ADMIN), brandController.update);

export default router;
```

### `src/routes/attendance.routes.ts`
```typescript
import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import { checkInSchema, checkOutSchema, attendanceQuerySchema } from '../validators/attendance.validator';

const router = Router();
router.use(authenticate);

router.get('/today', attendanceController.today);
router.get('/', validate(attendanceQuerySchema), attendanceController.history);
router.post('/check-in', validate(checkInSchema), attendanceController.checkIn);
router.post('/check-out', validate(checkOutSchema), attendanceController.checkOut);

export default router;
```

### `src/routes/leave.routes.ts`
```typescript
import { Router } from 'express';
import { leaveController } from '../controllers/leave.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createLeaveSchema, reviewLeaveSchema } from '../validators/leave.validator';
import { Role } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', leaveController.list);
router.post('/', validate(createLeaveSchema), leaveController.create);
router.patch(
  '/:id/review',
  authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER),
  validate(reviewLeaveSchema),
  leaveController.review
);

export default router;
```

### `src/routes/chat.routes.ts`
```typescript
import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { authenticate } from '../middlewares/authenticate';

const router = Router();
router.use(authenticate);

router.get('/rooms', chatController.rooms);
router.get('/rooms/:roomId/messages', chatController.messages);
router.post('/rooms/:roomId/messages', chatController.sendMessage);
router.post('/dm', chatController.createDM);

export default router;
```

### `src/routes/index.ts`
```typescript
import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import brandRoutes from './brand.routes';
import attendanceRoutes from './attendance.routes';
import leaveRoutes from './leave.routes';
import chatRoutes from './chat.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/brands', brandRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leave', leaveRoutes);
router.use('/chat', chatRoutes);

export default router;
```

---

## 18. Backend — Socket.io

### `src/socket/index.ts`
```typescript
import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { verifyAccessToken } from '../lib/jwt';
import { logger } from '../lib/logger';
import { registerChatHandlers } from './handlers/chat.handler';
import { registerPresenceHandlers } from './handlers/presence.handler';

export const initSocket = (httpServer: HttpServer): SocketServer => {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
      credentials: true,
    },
  });

  // Auth middleware — verify access token on every socket connection
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('Authentication required'));

    try {
      const user = verifyAccessToken(token);
      socket.data.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    logger.info(`Socket connected: ${user.email} (${socket.id})`);

    // Join brand room so brand-wide events can be emitted easily
    if (user.brandId) {
      socket.join(`brand:${user.brandId}`);
    }

    registerChatHandlers(io, socket);
    registerPresenceHandlers(io, socket);

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${user.email}`);
    });
  });

  return io;
};
```

### `src/socket/handlers/chat.handler.ts`
```typescript
import { Server, Socket } from 'socket.io';
import { chatService } from '../../services/chat.service';
import { Role } from '@prisma/client';
import { logger } from '../../lib/logger';

export const registerChatHandlers = (io: Server, socket: Socket) => {
  const user = socket.data.user;

  // Client joins a specific chat room channel
  socket.on('chat:join', (roomId: string) => {
    socket.join(`room:${roomId}`);
  });

  socket.on('chat:leave', (roomId: string) => {
    socket.leave(`room:${roomId}`);
  });

  // Client sends a message
  socket.on('chat:message', async (data: { roomId: string; content: string }) => {
    try {
      const message = await chatService.sendMessage(
        data.roomId, user.sub, data.content, user.role as Role
      );
      // Broadcast to all room members
      io.to(`room:${data.roomId}`).emit('chat:message', message);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send message';
      socket.emit('chat:error', { message });
      logger.error('Socket chat:message error', { error: message });
    }
  });

  // Typing indicators
  socket.on('chat:typing', (roomId: string) => {
    socket.to(`room:${roomId}`).emit('chat:typing', {
      userId: user.sub,
      name: `${user.email}`,
      roomId,
    });
  });

  socket.on('chat:stop_typing', (roomId: string) => {
    socket.to(`room:${roomId}`).emit('chat:stop_typing', { userId: user.sub, roomId });
  });
};
```

### `src/socket/handlers/presence.handler.ts`
```typescript
import { Server, Socket } from 'socket.io';

// Tracks online users per brand (in-memory — fine for MVP)
const onlineUsers = new Map<string, Set<string>>();

export const registerPresenceHandlers = (io: Server, socket: Socket) => {
  const user = socket.data.user;
  const brandKey = user.brandId ?? 'global';

  // Mark user online
  if (!onlineUsers.has(brandKey)) onlineUsers.set(brandKey, new Set());
  onlineUsers.get(brandKey)!.add(user.sub);

  // Notify brand members
  if (user.brandId) {
    io.to(`brand:${user.brandId}`).emit('presence:online', { userId: user.sub });
  }

  // Send current online list to the connecting user
  socket.emit('presence:list', {
    online: Array.from(onlineUsers.get(brandKey) ?? []),
  });

  socket.on('disconnect', () => {
    onlineUsers.get(brandKey)?.delete(user.sub);
    if (user.brandId) {
      io.to(`brand:${user.brandId}`).emit('presence:offline', { userId: user.sub });
    }
  });
};
```

---

## 19. Backend — `app.ts` and `index.ts`

### `src/app.ts`
```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { apiLimiter } from './middlewares/rateLimiter';
import { errorHandler } from './middlewares/errorHandler';
import routes from './routes';
import { config } from './config/env';

const app = express();

// Security
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  credentials: true,
}));

// Request parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logging
if (config.isDev) app.use(morgan('dev'));

// Rate limiting
app.use('/api', apiLimiter);

// Routes
app.use('/api', routes);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// Error handler (must be last)
app.use(errorHandler);

export default app;
```

### `src/index.ts`
```typescript
import http from 'http';
import app from './app';
import { initSocket } from './socket';
import { config } from './config/env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';

const httpServer = http.createServer(app);
initSocket(httpServer);

const start = async () => {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    httpServer.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err });
    process.exit(1);
  }
};

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received — shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

start();
```

---

## 20. Frontend — `package.json`

Path: `apps/frontend/package.json`

```json
{
  "name": "@attendance/frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "axios": "^1.7.2",
    "date-fns": "^3.6.0",
    "next": "14.2.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "socket.io-client": "^4.7.5",
    "zustand": "^4.5.2"
  },
  "devDependencies": {
    "@types/node": "^20.14.2",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "typescript": "^5.4.5"
  }
}
```

---

## 21. Frontend — Configuration Files

### `apps/frontend/next.config.ts`
```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
```

### `apps/frontend/tailwind.config.ts`
```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
    },
  },
  plugins: [],
};

export default config;
```

---

## 22. Frontend — Types

### `src/types/index.ts`
```typescript
export type Role = 'TIER1_GLOBAL_ADMIN' | 'TIER2_BRAND_MANAGER' | 'TIER3_EMPLOYEE';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type LeaveType = 'VACATION' | 'SICK' | 'PERSONAL' | 'UNPAID';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT';
export type ChatRoomType = 'ANNOUNCEMENT' | 'GENERAL' | 'DIRECT';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  jobTitle: string | null;
  avatarUrl: string | null;
  brandId: string | null;
  brand?: { id: string; name: string } | null;
  isActive: boolean;
  createdAt: string;
}

export interface Brand {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  _count?: { users: number };
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  note: string | null;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  brandId: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: string;
  endDate: string;
  reason: string;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  reviewer?: Pick<User, 'id' | 'firstName' | 'lastName'> | null;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: ChatRoomType;
  isDefault: boolean;
  brandId: string | null;
}

export interface Message {
  id: string;
  content: string;
  chatRoomId: string;
  senderId: string;
  createdAt: string;
  editedAt: string | null;
  sender: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
}

export interface PaginatedResponse<T> {
  records?: T[];
  messages?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}

export interface ApiError {
  message: string;
  errors?: { field: string; message: string }[];
}
```

---

## 23. Frontend — API Client

### `src/lib/api.ts`
```typescript
import axios, { AxiosError } from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api',
  withCredentials: true, // sends cookies (refresh token)
});

let isRefreshing = false;
let failedQueue: { resolve: (v: string) => void; reject: (e: unknown) => void }[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
};

// Attach access token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    if (error.response?.status !== 401 || original?._retry) {
      return Promise.reject(error);
    }
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        original.headers!.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }
    original._retry = true;
    isRefreshing = true;
    try {
      const { data } = await api.post<{ accessToken: string }>('/auth/refresh');
      localStorage.setItem('access_token', data.accessToken);
      processQueue(null, data.accessToken);
      original.headers!.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (err) {
      processQueue(err, null);
      localStorage.removeItem('access_token');
      window.location.href = '/login';
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;

// ── Typed API helpers ──────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ accessToken: string; user: import('../types').User }>('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<{ user: import('../types').User }>('/auth/me'),
};

export const usersApi = {
  list: () => api.get('/users'),
  getById: (id: string) => api.get(`/users/${id}`),
  create: (data: unknown) => api.post('/users', data),
  update: (id: string, data: unknown) => api.patch(`/users/${id}`, data),
  transfer: (id: string, targetBrandId: string) =>
    api.post(`/users/${id}/transfer`, { targetBrandId }),
};

export const brandsApi = {
  list: () => api.get('/brands'),
  getById: (id: string) => api.get(`/brands/${id}`),
  create: (data: unknown) => api.post('/brands', data),
  update: (id: string, data: unknown) => api.patch(`/brands/${id}`, data),
};

export const attendanceApi = {
  today: () => api.get('/attendance/today'),
  history: (params?: Record<string, unknown>) =>
    api.get('/attendance', { params }),
  checkIn: (note?: string) => api.post('/attendance/check-in', { note }),
  checkOut: (note?: string) => api.post('/attendance/check-out', { note }),
};

export const leaveApi = {
  list: (status?: string) => api.get('/leave', { params: { status } }),
  create: (data: unknown) => api.post('/leave', data),
  review: (id: string, data: unknown) => api.patch(`/leave/${id}/review`, data),
};

export const chatApi = {
  rooms: () => api.get('/chat/rooms'),
  messages: (roomId: string, page = 1) =>
    api.get(`/chat/rooms/${roomId}/messages`, { params: { page } }),
  send: (roomId: string, content: string) =>
    api.post(`/chat/rooms/${roomId}/messages`, { content }),
  createDM: (targetUserId: string) => api.post('/chat/dm', { targetUserId }),
};
```

### `src/lib/socket.ts`
```typescript
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000', {
      auth: { token },
      autoConnect: false,
    });
  }
  return socket;
};

export const connectSocket = (token: string) => {
  const s = getSocket();
  s.auth = { token };
  s.connect();
  return s;
};

export const disconnectSocket = () => {
  if (socket?.connected) {
    socket.disconnect();
    socket = null;
  }
};
```

---

## 24. Frontend — State (Zustand)

### `src/store/authStore.ts`
```typescript
import { create } from 'zustand';
import { User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: true,

  setAuth: (user, accessToken) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', accessToken);
    }
    set({ user, accessToken, isLoading: false });
  },

  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
    }
    set({ user: null, accessToken: null, isLoading: false });
  },

  setLoading: (isLoading) => set({ isLoading }),
}));
```

### `src/store/chatStore.ts`
```typescript
import { create } from 'zustand';
import { ChatRoom, Message } from '../types';

interface ChatState {
  rooms: ChatRoom[];
  activeRoomId: string | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, string[]>;
  setRooms: (rooms: ChatRoom[]) => void;
  setActiveRoom: (roomId: string) => void;
  addMessage: (roomId: string, message: Message) => void;
  setMessages: (roomId: string, messages: Message[]) => void;
  setTyping: (roomId: string, userId: string, isTyping: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  rooms: [],
  activeRoomId: null,
  messages: {},
  typingUsers: {},

  setRooms: (rooms) => set({ rooms }),

  setActiveRoom: (activeRoomId) => set({ activeRoomId }),

  addMessage: (roomId, message) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [roomId]: [...(state.messages[roomId] ?? []), message],
      },
    })),

  setMessages: (roomId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [roomId]: messages },
    })),

  setTyping: (roomId, userId, isTyping) =>
    set((state) => {
      const current = state.typingUsers[roomId] ?? [];
      return {
        typingUsers: {
          ...state.typingUsers,
          [roomId]: isTyping
            ? Array.from(new Set([...current, userId]))
            : current.filter((id) => id !== userId),
        },
      };
    }),
}));
```

---

## 25. Frontend — Hooks

### `src/hooks/useAuth.ts`
```typescript
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';

export const useAuth = () => {
  const { user, accessToken, isLoading, setAuth, clearAuth, setLoading } = useAuthStore();
  const router = useRouter();

  // Bootstrap: restore session on page load
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) { setLoading(false); return; }

    authApi.me()
      .then(({ data }) => setAuth(data.user, token))
      .catch(() => { clearAuth(); })
      .finally(() => setLoading(false));
  }, []);

  // Connect socket when authenticated
  useEffect(() => {
    if (accessToken) {
      connectSocket(accessToken);
    } else {
      disconnectSocket();
    }
  }, [accessToken]);

  const login = async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    setAuth(data.user, data.accessToken);
    return data.user;
  };

  const logout = async () => {
    await authApi.logout();
    clearAuth();
    router.push('/login');
  };

  return { user, isLoading, login, logout };
};
```

### `src/hooks/useSocket.ts`
```typescript
'use client';
import { useEffect } from 'react';
import { getSocket } from '../lib/socket';
import { useChatStore } from '../store/chatStore';
import { Message } from '../types';

export const useSocket = () => {
  const { addMessage, setTyping } = useChatStore();

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) return;

    socket.on('chat:message', (message: Message) => {
      addMessage(message.chatRoomId, message);
    });

    socket.on('chat:typing', ({ userId, roomId }: { userId: string; roomId: string }) => {
      setTyping(roomId, userId, true);
    });

    socket.on('chat:stop_typing', ({ userId, roomId }: { userId: string; roomId: string }) => {
      setTyping(roomId, userId, false);
    });

    return () => {
      socket.off('chat:message');
      socket.off('chat:typing');
      socket.off('chat:stop_typing');
    };
  }, [addMessage, setTyping]);
};
```

### `src/hooks/useToast.ts`
```typescript
'use client';
import { useState, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

export const useToast = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((message: string, type: ToastType = 'info') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, show, dismiss };
};
```

---

## 26. Frontend — UI Components

All components must be fully implemented — no stubs.

### `src/components/ui/Button.tsx`
```tsx
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
    const variants = {
      primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
      secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-blue-500',
      danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
      ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-500',
    };
    const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
```

> **Note to agent:** Also create `src/lib/utils.ts` with the `cn` helper:
> ```typescript
> import { type ClassValue, clsx } from 'clsx';
> import { twMerge } from 'tailwind-merge';
> export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
> ```
> And add `clsx` and `tailwind-merge` to `package.json` dependencies.

### `src/components/ui/Badge.tsx`
```tsx
import { cn } from '../../lib/utils';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const variants: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  neutral: 'bg-gray-100 text-gray-700',
};

export const Badge = ({ children, variant = 'neutral', className }: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) => (
  <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant], className)}>
    {children}
  </span>
);
```

### `src/components/ui/Card.tsx`
```tsx
import { cn } from '../../lib/utils';

export const Card = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('bg-white rounded-xl border border-gray-200 shadow-sm', className)}>
    {children}
  </div>
);

export const CardHeader = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('px-6 py-4 border-b border-gray-200', className)}>{children}</div>
);

export const CardContent = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('px-6 py-4', className)}>{children}</div>
);
```

### `src/components/ui/Input.tsx`
```tsx
import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => (
    <div className="space-y-1">
      {label && <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label>}
      <input
        ref={ref}
        id={id}
        className={cn(
          'block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm',
          'placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500',
          error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';
```

### `src/components/ui/Modal.tsx`
```tsx
'use client';
import { useEffect } from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export const Modal = ({ isOpen, onClose, title, children, className }: ModalProps) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={cn('relative z-10 bg-white rounded-xl shadow-xl w-full max-w-lg mx-4', className)}>
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>✕</Button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};
```

---

## 27. Frontend — Layout Components

### `src/components/layout/Sidebar.tsx`
```tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '⊞', roles: ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER', 'TIER3_EMPLOYEE'] },
  { href: '/dashboard/attendance', label: 'Attendance', icon: '✓', roles: ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER', 'TIER3_EMPLOYEE'] },
  { href: '/dashboard/leave', label: 'Leave', icon: '📅', roles: ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER', 'TIER3_EMPLOYEE'] },
  { href: '/dashboard/chat', label: 'Chat', icon: '💬', roles: ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER', 'TIER3_EMPLOYEE'] },
  { href: '/dashboard/users', label: 'Users', icon: '👥', roles: ['TIER1_GLOBAL_ADMIN', 'TIER2_BRAND_MANAGER'] },
  { href: '/dashboard/brands', label: 'Brands', icon: '🏢', roles: ['TIER1_GLOBAL_ADMIN'] },
];

export const Sidebar = () => {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  const visible = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-white flex flex-col">
      <div className="px-6 py-5 border-b border-gray-700">
        <h1 className="text-lg font-semibold tracking-tight">Attendance HQ</h1>
        {user.brand && <p className="text-xs text-gray-400 mt-0.5">{user.brand.name}</p>}
      </div>
      <nav className="flex-1 px-4 py-4 space-y-1">
        {visible.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
              pathname === item.href
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-gray-800 hover:text-white'
            )}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="px-4 py-4 border-t border-gray-700">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold">
            {user.firstName[0]}{user.lastName[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
            <p className="text-xs text-gray-400 truncate">{user.jobTitle ?? user.role}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
```

### `src/components/layout/Header.tsx`
```tsx
'use client';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';

export const Header = ({ title }: { title: string }) => {
  const { logout } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <Button variant="ghost" size="sm" onClick={logout}>Sign out</Button>
    </header>
  );
};
```

### `src/components/layout/DashboardShell.tsx`
```tsx
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const DashboardShell = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="flex h-screen bg-gray-50">
    <Sidebar />
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header title={title} />
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  </div>
);
```

---

## 28. Frontend — Feature Components

### `src/components/attendance/AttendanceButton.tsx`
```tsx
'use client';
import { useState, useEffect } from 'react';
import { attendanceApi } from '../../lib/api';
import { AttendanceRecord } from '../../types';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { format } from 'date-fns';

export const AttendanceButton = () => {
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    attendanceApi.today()
      .then(({ data }) => setRecord(data?.checkedIn === false ? null : data))
      .catch(() => {});
  }, []);

  const handleCheckIn = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await attendanceApi.checkIn();
      setRecord(data);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? 'Failed to check in');
    } finally { setLoading(false); }
  };

  const handleCheckOut = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await attendanceApi.checkOut();
      setRecord(data);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? 'Failed to check out');
    } finally { setLoading(false); }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Today's Attendance</h3>
        <span className="text-sm text-gray-500">{format(new Date(), 'EEEE, MMMM d')}</span>
      </div>

      {record ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant={record.status === 'PRESENT' ? 'success' : record.status === 'LATE' ? 'warning' : 'danger'}>
              {record.status}
            </Badge>
          </div>
          <p className="text-sm text-gray-600">
            Checked in: {record.checkIn ? format(new Date(record.checkIn), 'h:mm a') : '—'}
          </p>
          <p className="text-sm text-gray-600">
            Checked out: {record.checkOut ? format(new Date(record.checkOut), 'h:mm a') : 'Not yet'}
          </p>
          {!record.checkOut && (
            <Button onClick={handleCheckOut} loading={loading} variant="secondary">
              Check Out
            </Button>
          )}
        </div>
      ) : (
        <Button onClick={handleCheckIn} loading={loading}>
          Check In
        </Button>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
};
```

### `src/components/leave/LeaveRequestForm.tsx`
```tsx
'use client';
import { useState } from 'react';
import { leaveApi } from '../../lib/api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

const leaveTypes = ['VACATION', 'SICK', 'PERSONAL', 'UNPAID'] as const;

export const LeaveRequestForm = ({ onSuccess }: { onSuccess: () => void }) => {
  const [form, setForm] = useState({
    type: 'VACATION' as typeof leaveTypes[number],
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await leaveApi.create({
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
      });
      onSuccess();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? 'Failed to submit request');
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type</label>
        <select
          value={form.type}
          onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as typeof leaveTypes[number] }))}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {leaveTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <Input
        type="date" label="Start Date" value={form.startDate}
        onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} required
      />
      <Input
        type="date" label="End Date" value={form.endDate}
        onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} required
      />
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
        <textarea
          value={form.reason}
          onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
          rows={3}
          required
          minLength={10}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" loading={loading} className="w-full">Submit Request</Button>
    </form>
  );
};
```

### `src/components/chat/ChatRoom.tsx`
```tsx
'use client';
import { useState, useEffect, useRef } from 'react';
import { chatApi } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { Message } from '../../types';
import { MessageBubble } from './MessageBubble';

export const ChatRoom = ({ roomId }: { roomId: string }) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { messages, setMessages, addMessage, typingUsers } = useChatStore();
  const user = useAuthStore((s) => s.user);
  const socket = getSocket();

  const roomMessages = messages[roomId] ?? [];
  const typing = typingUsers[roomId] ?? [];

  useEffect(() => {
    chatApi.messages(roomId).then(({ data }) => {
      setMessages(roomId, data.messages ?? []);
    });
    socket.emit('chat:join', roomId);
    return () => { socket.emit('chat:leave', roomId); };
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages]);

  const send = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    socket.emit('chat:stop_typing', roomId);
    try {
      const { data } = await chatApi.send(roomId, input.trim());
      addMessage(roomId, data);
      setInput('');
    } finally { setSending(false); }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  let typingTimeout: ReturnType<typeof setTimeout>;
  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    socket.emit('chat:typing', roomId);
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => socket.emit('chat:stop_typing', roomId), 1500);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {roomMessages.map((msg: Message) => (
          <MessageBubble key={msg.id} message={msg} isOwn={msg.senderId === user?.id} />
        ))}
        {typing.length > 0 && (
          <p className="text-xs text-gray-400 px-2">Someone is typing…</p>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="border-t border-gray-200 p-4 flex gap-2">
        <input
          value={input}
          onChange={handleTyping}
          onKeyDown={handleKeyDown}
          placeholder="Type a message…"
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          onClick={send}
          disabled={!input.trim() || sending}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  );
};
```

### `src/components/chat/MessageBubble.tsx`
```tsx
import { Message } from '../../types';
import { format } from 'date-fns';

export const MessageBubble = ({ message, isOwn }: { message: Message; isOwn: boolean }) => (
  <div className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
    <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center text-xs font-bold flex-shrink-0">
      {message.sender.firstName[0]}{message.sender.lastName[0]}
    </div>
    <div className={`max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
      <div className={`rounded-2xl px-4 py-2 text-sm ${isOwn ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
        {message.content}
      </div>
      <span className="text-xs text-gray-400 mt-1 px-1">
        {format(new Date(message.createdAt), 'h:mm a')}
      </span>
    </div>
  </div>
);
```

---

## 29. Frontend — Pages

### `src/app/layout.tsx`
```tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Attendance Platform',
  description: 'Multi-brand employee attendance and management',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
```

> Create `src/app/globals.css` containing:
> ```css
> @tailwind base;
> @tailwind components;
> @tailwind utilities;
> ```

### `src/app/page.tsx`
```tsx
import { redirect } from 'next/navigation';
export default function Home() { redirect('/dashboard'); }
```

### `src/app/(auth)/login/page.tsx`
```tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch {
      setError('Invalid email or password');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 w-full max-w-sm space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance Platform</h1>
          <p className="text-sm text-gray-500 mt-1">Sign in to your account</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input id="email" type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input id="password" type="password" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" loading={loading} className="w-full">Sign in</Button>
        </form>
        <div className="text-xs text-gray-400 space-y-1">
          <p>Demo: admin@platform.dev / Admin1234!</p>
          <p>Demo: alice@alpha.dev / Employee1234!</p>
        </div>
      </div>
    </div>
  );
}
```

### `src/app/(dashboard)/layout.tsx`
```tsx
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../lib/api';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, setAuth, clearAuth, setLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) { setLoading(false); router.replace('/login'); return; }

    if (!user) {
      authApi.me()
        .then(({ data }) => setAuth(data.user, token))
        .catch(() => { clearAuth(); router.replace('/login'); })
        .finally(() => setLoading(false));
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;
  return <>{children}</>;
}
```

### `src/app/(dashboard)/page.tsx`
```tsx
'use client';
import { useEffect, useState } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { AttendanceButton } from '../../components/attendance/AttendanceButton';
import { useAuthStore } from '../../store/authStore';
import { leaveApi } from '../../lib/api';
import { LeaveRequest } from '../../types';
import { Badge } from '../../components/ui/Badge';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [pendingLeave, setPendingLeave] = useState<LeaveRequest[]>([]);

  useEffect(() => {
    leaveApi.list('PENDING').then(({ data }) => setPendingLeave(data));
  }, []);

  return (
    <DashboardShell title="Dashboard">
      <div className="space-y-6">
        <p className="text-gray-600">Welcome back, <strong>{user?.firstName}</strong>!</p>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <AttendanceButton />
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Pending Leave Requests</h3>
            {pendingLeave.length === 0 ? (
              <p className="text-sm text-gray-500">No pending requests</p>
            ) : (
              <ul className="space-y-2">
                {pendingLeave.slice(0, 5).map((req) => (
                  <li key={req.id} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">
                      {req.user?.firstName} {req.user?.lastName}
                    </span>
                    <Badge variant="warning">{req.type}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
```

### `src/app/(dashboard)/attendance/page.tsx`
```tsx
'use client';
import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { AttendanceButton } from '../../../components/attendance/AttendanceButton';
import { attendanceApi } from '../../../lib/api';
import { AttendanceRecord } from '../../../types';
import { Badge } from '../../../components/ui/Badge';
import { format } from 'date-fns';

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    attendanceApi.history({ limit: 30 })
      .then(({ data }) => setRecords(data.records ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell title="Attendance">
      <div className="space-y-6">
        <AttendanceButton />
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">History</h3>
          </div>
          {loading ? (
            <div className="p-6 text-center text-gray-400">Loading…</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-6 py-3 text-left font-medium">Date</th>
                  <th className="px-6 py-3 text-left font-medium">Check In</th>
                  <th className="px-6 py-3 text-left font-medium">Check Out</th>
                  <th className="px-6 py-3 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3">{format(new Date(r.date), 'MMM d, yyyy')}</td>
                    <td className="px-6 py-3">{r.checkIn ? format(new Date(r.checkIn), 'h:mm a') : '—'}</td>
                    <td className="px-6 py-3">{r.checkOut ? format(new Date(r.checkOut), 'h:mm a') : '—'}</td>
                    <td className="px-6 py-3">
                      <Badge variant={r.status === 'PRESENT' ? 'success' : r.status === 'LATE' ? 'warning' : 'danger'}>
                        {r.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
```

### `src/app/(dashboard)/leave/page.tsx`
```tsx
'use client';
import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { LeaveRequestForm } from '../../../components/leave/LeaveRequestForm';
import { leaveApi } from '../../../lib/api';
import { LeaveRequest } from '../../../types';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { useAuthStore } from '../../../store/authStore';
import { format } from 'date-fns';

export default function LeavePage() {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [showForm, setShowForm] = useState(false);
  const user = useAuthStore((s) => s.user);

  const load = () =>
    leaveApi.list().then(({ data }) => setRequests(data));

  useEffect(() => { load(); }, []);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await leaveApi.review(id, { status });
    load();
  };

  const statusVariant = (s: string) =>
    s === 'APPROVED' ? 'success' : s === 'REJECTED' ? 'danger' : 'warning';

  const canReview = user?.role !== 'TIER3_EMPLOYEE';

  return (
    <DashboardShell title="Leave Requests">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900">Leave Requests</h3>
          <Button onClick={() => setShowForm(true)}>New Request</Button>
        </div>

        <div className="bg-white rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-6 py-3 text-left font-medium">Employee</th>
                <th className="px-6 py-3 text-left font-medium">Type</th>
                <th className="px-6 py-3 text-left font-medium">Dates</th>
                <th className="px-6 py-3 text-left font-medium">Status</th>
                {canReview && <th className="px-6 py-3 text-left font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3">{req.user?.firstName} {req.user?.lastName}</td>
                  <td className="px-6 py-3">{req.type}</td>
                  <td className="px-6 py-3">
                    {format(new Date(req.startDate), 'MMM d')} – {format(new Date(req.endDate), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-3">
                    <Badge variant={statusVariant(req.status)}>{req.status}</Badge>
                  </td>
                  {canReview && (
                    <td className="px-6 py-3">
                      {req.status === 'PENDING' && req.userId !== user?.id && (
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => handleReview(req.id, 'APPROVED')}>Approve</Button>
                          <Button size="sm" variant="danger" onClick={() => handleReview(req.id, 'REJECTED')}>Reject</Button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Leave Request">
          <LeaveRequestForm onSuccess={() => { setShowForm(false); load(); }} />
        </Modal>
      </div>
    </DashboardShell>
  );
}
```

### `src/app/(dashboard)/chat/page.tsx`
```tsx
'use client';
import { useEffect } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { ChatRoom } from '../../../components/chat/ChatRoom';
import { useChatStore } from '../../../store/chatStore';
import { useSocket } from '../../../hooks/useSocket';
import { chatApi } from '../../../lib/api';
import { cn } from '../../../lib/utils';

export default function ChatPage() {
  const { rooms, activeRoomId, setRooms, setActiveRoom } = useChatStore();
  useSocket();

  useEffect(() => {
    chatApi.rooms().then(({ data }) => {
      setRooms(data);
      if (data.length > 0 && !activeRoomId) setActiveRoom(data[0].id);
    });
  }, []);

  return (
    <DashboardShell title="Chat">
      <div className="flex h-[calc(100vh-8rem)] bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Room list */}
        <aside className="w-56 border-r border-gray-200 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Rooms</p>
          </div>
          <nav className="flex-1 overflow-y-auto p-2 space-y-1">
            {rooms.map((room) => (
              <button
                key={room.id}
                onClick={() => setActiveRoom(room.id)}
                className={cn(
                  'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                  activeRoomId === room.id
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                )}
              >
                {room.type === 'ANNOUNCEMENT' ? '📣 ' : room.type === 'DIRECT' ? '💬 ' : '# '}
                {room.name}
              </button>
            ))}
          </nav>
        </aside>

        {/* Chat area */}
        <div className="flex-1 flex flex-col">
          {activeRoomId ? (
            <ChatRoom roomId={activeRoomId} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              Select a room to start chatting
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
```

### `src/app/(dashboard)/users/page.tsx`
```tsx
'use client';
import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { usersApi } from '../../../lib/api';
import { User } from '../../../types';
import { Badge } from '../../../components/ui/Badge';

const roleBadge = (role: string) =>
  role === 'TIER1_GLOBAL_ADMIN' ? 'danger' : role === 'TIER2_BRAND_MANAGER' ? 'warning' : 'info';

const roleLabel = (role: string) =>
  role === 'TIER1_GLOBAL_ADMIN' ? 'Global Admin' : role === 'TIER2_BRAND_MANAGER' ? 'Manager' : 'Employee';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    usersApi.list().then(({ data }) => setUsers(data));
  }, []);

  return (
    <DashboardShell title="Users">
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">All Users ({users.length})</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-6 py-3 text-left font-medium">Name</th>
              <th className="px-6 py-3 text-left font-medium">Email</th>
              <th className="px-6 py-3 text-left font-medium">Role</th>
              <th className="px-6 py-3 text-left font-medium">Brand</th>
              <th className="px-6 py-3 text-left font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-6 py-3 font-medium">{u.firstName} {u.lastName}</td>
                <td className="px-6 py-3 text-gray-500">{u.email}</td>
                <td className="px-6 py-3">
                  <Badge variant={roleBadge(u.role)}>{roleLabel(u.role)}</Badge>
                </td>
                <td className="px-6 py-3 text-gray-500">{u.brand?.name ?? '—'}</td>
                <td className="px-6 py-3">
                  <Badge variant={u.isActive ? 'success' : 'neutral'}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
```

### `src/app/(dashboard)/brands/page.tsx`
```tsx
'use client';
import { useEffect, useState } from 'react';
import { DashboardShell } from '../../../components/layout/DashboardShell';
import { brandsApi } from '../../../lib/api';
import { Brand } from '../../../types';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);

  const load = () => brandsApi.list().then(({ data }) => setBrands(data));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await brandsApi.create(form);
      setShowCreate(false);
      setForm({ name: '', description: '' });
      load();
    } finally { setLoading(false); }
  };

  return (
    <DashboardShell title="Brands">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900">All Brands</h3>
          <Button onClick={() => setShowCreate(true)}>New Brand</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {brands.map((brand) => (
            <div key={brand.id} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900">{brand.name}</h4>
                  {brand.description && <p className="text-sm text-gray-500 mt-0.5">{brand.description}</p>}
                </div>
                <Badge variant={brand.isActive ? 'success' : 'neutral'}>
                  {brand.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-sm text-gray-500">{brand._count?.users ?? 0} employees</p>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Brand">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Brand Name" value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full">Create Brand</Button>
        </form>
      </Modal>
    </DashboardShell>
  );
}
```

---

## 30. Final Checklist for the Agent

Before marking the task complete, verify every item on this list:

**Infrastructure**
- [ ] `Makefile` exists at root — `make up-dev`, `make down`, `make clean` all work
- [ ] `docker-compose.yml` starts db, backend, and frontend with proper health checks and depends_on
- [ ] Both `apps/backend/Dockerfile` and `apps/frontend/Dockerfile` have `development` and `production` stages
- [ ] `.env.example` exists at root with all required variables
- [ ] `pnpm-workspace.yaml` present at root

**Backend**
- [ ] All 6 route files exist in `src/routes/` and are mounted in `src/routes/index.ts`
- [ ] All 6 controller files exist in `src/controllers/`
- [ ] All 6 service files exist in `src/services/`
- [ ] All 5 middleware files exist in `src/middlewares/`
- [ ] All 4 validator files exist in `src/validators/`
- [ ] Socket handlers exist in `src/socket/handlers/`
- [ ] Prisma schema has all 10 models/enums exactly as specified
- [ ] Seed creates all 6 users across 2 brands with default chat rooms
- [ ] `src/index.ts` creates HTTP server, initialises Socket.io, connects Prisma
- [ ] `src/app.ts` registers all middlewares, routes, and error handler

**Frontend**
- [ ] All 8 pages exist and are fully implemented (no stubs)
- [ ] Auth flow: login page → JWT stored in localStorage → `Authorization` header on all requests
- [ ] Refresh token auto-refresh interceptor is active in `src/lib/api.ts`
- [ ] Sidebar shows only nav items relevant to the logged-in user's role
- [ ] Dashboard layout redirects unauthenticated users to `/login`
- [ ] Socket connection established after login, disconnected on logout
- [ ] Chat page shows rooms, messages, send, typing indicator

**Data flow**
- [ ] Check-in/check-out enforces one-per-day, detects late arrival
- [ ] Leave requests route to the right brand manager; Tier 2 cannot self-approve
- [ ] Announcements room: only Tier 2+ can post
- [ ] DMs only allowed within the same brand
- [ ] Tier 1 can see all brands, all users, enter any account

---

## 31. Getting Started (for humans)

```bash
# 1. Clone and enter the repo
git clone <repo> attendance-platform && cd attendance-platform

# 2. Start everything (first run builds images, runs migrations, seeds DB)
make up-dev

# 3. Open the app
open http://localhost:3000

# 4. Sign in with a seed account
#    admin@platform.dev / Admin1234!

# 5. To stop everything
make down

# 6. To wipe everything and start fresh
make clean && make up-dev
```

---

*End of MVP Agent Prompt — all sections are hard requirements.*