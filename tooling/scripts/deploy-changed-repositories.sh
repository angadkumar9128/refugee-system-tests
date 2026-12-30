#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="${REFUGEE_SYSTEM_WORKSPACE:-/home/kumar/REFUGEE-SYSTEM}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CHANGED="${CHANGED_REPOSITORIES:-}"
if [[ ! -d "$ROOT/repositories" ]]; then
  echo "[deploy] Workspace not found: $ROOT" >&2
  exit 2
fi
if [[ -z "$CHANGED" ]]; then
  echo "[deploy] No changed repositories supplied; nothing to deploy."
  exit 0
fi

declare -A selected=()
for name in ${CHANGED//,/ }; do
  case "$name" in
    REFUGEE_PBMS)
      selected[pbms]=1
      selected[bridge]=1
      selected[dashboard]=1
      ;;
    Refugee-Registry)
      selected[registry]=1
      selected[bridge]=1
      selected[dashboard]=1
      ;;
    Refugee-SPAR)
      selected[spar]=1
      selected[bridge]=1
      selected[dashboard]=1
      ;;
    Refugee-G2P-Bridge)
      selected[bridge]=1
      selected[dashboard]=1
      ;;
    Refugee-Dashboard)
      selected[dashboard]=1
      ;;
    Staff-Portal-Hub)
      selected[staff_portal]=1
      ;;
    CI-CD-Monitor)
      echo "[deploy] CI-CD-Monitor contains reporting workflows only; no local app image/container to rebuild."
      ;;
    *)
      echo "[deploy] ERROR: unknown repository '$name'." >&2
      exit 2
      ;;
  esac
done

run_stack() {
  local repo="$1"
  echo
  echo "========== Deploying $repo =========="
  cd "$ROOT/repositories/$repo"
  ./scripts/up.sh
}

run_registry_stack() {
  cd "$ROOT/repositories/Refugee-Registry"
  echo
  echo "========== Deploying Refugee-Registry =========="
  echo "[deploy] Automated Registry refresh: LOAD_SAMPLE_DATA=false."
  if ! LOAD_SAMPLE_DATA=false ./scripts/up.sh; then
    echo "[deploy] Registry startup/bootstrap failed on the first attempt." >&2
    echo "[deploy] Waiting 20 seconds for Keycloak and dependent services, then retrying once." >&2
    sleep 20
    # Registry bootstrap and seed operations are designed to be repeatable.
    # Do not load demo/sample beneficiaries during an automated refresh.
    LOAD_SAMPLE_DATA=false ./scripts/up.sh
  fi
}

# Keep the dependency order: Registry -> SPAR -> PBMS -> Bridge -> Dashboard.
if [[ -n "${selected[registry]:-}" ]]; then
  run_registry_stack
fi

if [[ -n "${selected[spar]:-}" ]]; then
  run_stack Refugee-SPAR
fi

if [[ -n "${selected[pbms]:-}" ]]; then
  echo "[deploy] Aligning PBMS default Keycloak credentials with the shared Registry Keycloak instance."
  python3 "$SCRIPT_DIR/prepare-pbms-keycloak-env.py" "$ROOT/repositories"
  run_stack REFUGEE_PBMS
fi

if [[ -n "${selected[bridge]:-}" ]]; then
  echo
  echo "[deploy] Applying Bridge read-only grants to PBMS and Registry databases."
  cd "$ROOT/repositories/Refugee-G2P-Bridge"
  ./scripts/grant-bridge-readonly.sh
  ./scripts/up.sh
fi

if [[ -n "${selected[dashboard]:-}" ]]; then
  run_stack Refugee-Dashboard
fi

if [[ -n "${selected[staff_portal]:-}" ]]; then
  echo
  echo "========== Building Staff-Portal-Hub =========="
  cd "$ROOT/repositories/Staff-Portal-Hub/Portal_hub"
  npm ci
  npm run lint
  npm run build
  # Reuse the local Registry Keycloak admin credentials without printing them.
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/repositories/Refugee-Registry/.env"
  set +a
  KEYCLOAK_ADMIN="${REFUGEE_KEYCLOAK_ADMIN:-admin}" \
  KEYCLOAK_ADMIN_PASSWORD="${REFUGEE_KEYCLOAK_ADMIN_PASSWORD:-}" \
    npm run setup:sso
fi

if [[ -z "${selected[registry]:-}${selected[spar]:-}${selected[pbms]:-}${selected[bridge]:-}${selected[dashboard]:-}${selected[staff_portal]:-}" ]]; then
  echo "[deploy] No application stack required a rebuild."
  exit 0
fi

echo
echo "[deploy] Selected Docker Compose application stacks completed their build/startup steps."
if declare -p selected | grep -q "staff_portal"; then
  echo "[deploy] Staff-Portal-Hub passed lint/build and SSO configuration; it has no Docker Compose stack, so this workflow did not restart a running web server/container."
fi
