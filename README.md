# Employee Attendance & Management Platform

A multi-group, role-based employee attendance and management platform built with Next.js, Express, PostgreSQL, and Socket.io.

## Tech Stack

| Layer      | Technology                                  |
|------------|---------------------------------------------|
| Frontend   | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Backend    | Node.js + Express + TypeScript              |
| Database   | PostgreSQL 16 via Prisma ORM                |
| Auth       | JWT (short-lived access + long-lived refresh tokens) |
| Real-time  | Socket.io                                   |
| Containers | Docker + Docker Compose                     |

## Getting Started

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development without Docker)
- pnpm

### Quick Start

```bash
# Copy environment variables
cp .env.example .env

# Start all services (Docker)
make up-dev
```

### User Roles

| Tier  | Role                | Description                          |
|-------|---------------------|--------------------------------------|
| Tier 1| Global Admin        | Super admin across all groups        |
| Tier 2| Group Admin         | Manages users within their group     |
| Tier 3| Employee            | Standard user with limited access    |

### Test Accounts

| Role                 | Email                  | Password        |
|----------------------|------------------------|-----------------|
| Tier 1 Global Admin  | admin@platform.dev     | Admin1234!      |
| Tier 2 Alpha Group Admin | manager@alpha.dev      | Manager1234!    |
| Tier 2 Beta Group Admin  | manager@beta.dev       | Manager1234!    |
| Tier 3 Employee      | alice@alpha.dev        | Employee1234!   |
| Tier 3 Employee      | bob@alpha.dev          | Employee1234!   |
| Tier 3 Employee      | carol@beta.dev         | Employee1234!   |

### Available Commands

```bash
make up-dev     # Start all services
make down       # Stop all services
make logs       # Follow logs
make clean      # Full reset (removes volumes)
make migrate    # Run Prisma migrations
make seed       # Run database seed
make peek       # Show seeded test users and login credentials
```
# attendence
