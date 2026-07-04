# ============================================================
#  Attendance Platform — Makefile
# ============================================================
.PHONY: up-dev down clean logs ps shell-backend shell-db migrate seed peek

# Copy .env if it doesn't exist yet
.env:
	cp .env.example .env
	@echo ".env created from .env.example — review it before starting."

## Start all services in development mode (with hot-reload)
up-dev: .env
	@docker compose up --build --renew-anon-volumes -d --wait --wait-timeout 180 || { \
		echo ""; \
		echo "ERROR: Failed to build or start the development stack."; \
		echo "Run 'make logs' for container details, then retry 'make up-dev'."; \
		exit 1; \
	}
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
	@docker compose exec backend pnpm prisma migrate dev || { \
		echo ""; \
		echo "ERROR: Database migration failed. Make sure the stack is running with 'make up-dev'."; \
		exit 1; \
	}

## Run the database seed inside the running backend container
seed:
	@docker compose exec backend pnpm prisma db seed || { \
		echo ""; \
		echo "ERROR: Database seeding failed. Make sure the backend and database are running."; \
		exit 1; \
	}

## Show the seeded test users and their login credentials
peek:
	@docker compose exec -T backend pnpm peek || { \
		echo ""; \
		echo "ERROR: Could not show seeded users."; \
		echo "Start the stack with 'make up-dev', then run 'make seed' if the database is empty."; \
		exit 1; \
	}
