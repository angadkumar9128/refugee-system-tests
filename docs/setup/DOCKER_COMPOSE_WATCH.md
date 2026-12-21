# Docker Compose Watch - Refugee System

## Start automatic local rebuilds

From Ubuntu-24.04 (WSL):

```bash
cd /home/kumar/REFUGEE-SYSTEM
chmod +x tooling/scripts/watch-all.sh
./tooling/scripts/watch-all.sh
```

Start the five application stacks first using their normal startup scripts. Keep this terminal open. The watcher uses `--no-up`, so it does not start/recreate the stacks at launch; it only monitors the running projects and rebuilds the configured application services when their watched source files change.

Press **Ctrl+C** to stop the watchers. This does not run `docker compose down`, remove containers, or delete database volumes.

## Covered repositories

- Refugee-Registry: refugee extension, staff API/Celery images, staff UI image.
- Refugee-SPAR: mapper and beneficiary APIs, including their vendored source packages.
- Refugee-G2P-Bridge: bridge APIs/workers and Example Bank APIs/workers.
- REFUGEE_PBMS: PBMS staff API and Celery images are rebuilt by Compose Watch. Odoo addons already use a bind mount, so a companion Python file watcher detects addon edits and restarts only the Odoo container (no Odoo image rebuild).
- Refugee-Dashboard: API and the three dashboard UI images.

## Not Compose-Watch targets

- Staff-Portal-Hub: currently runs as a host Vite development server, so Vite HMR handles frontend source changes. Its Keycloak compose file is a separate identity dependency, not a portal application image.
- CI-CD-Monitor: currently has no application Docker Compose stack.
- Superset-Dashboard: no local checkout/Compose project was present during setup.

## Important behavior

- Source changes in watched paths cause a rebuild and recreation of the affected service(s).
- PBMS Odoo addon changes are synchronized to the existing addon mount and the Odoo container is restarted. A Python module/schema change may still require an Odoo module upgrade from the Odoo UI/CLI; restart alone does not upgrade modules.
- Changes to environment files, Compose YAML, external image tags, secrets, database initialization scripts, or unwatched files are not automatically rebuilt by these rules. Review and apply those deliberately.
- Do not use `docker compose down -v`, repository reset/clean commands, or database reset scripts during normal development.
- A change to a shared vendored package may rebuild multiple services that depend on it; that is intentional.

## Manual rebuild fallback

From the relevant repository folder, for example:

```bash
cd /home/kumar/REFUGEE-SYSTEM/repositories/Refugee-G2P-Bridge
docker compose up -d --build
```

For Registry and PBMS, normal Compose invocation also reads their local `docker-compose.override.yml` when run without explicit `-f` options.

## Check running services

```bash
docker compose ps
```

Run that command inside the relevant repository directory. To inspect a rebuild, watch the Compose Watch terminal and then run `docker compose ps` and `docker compose logs --tail=80 <service>`.
