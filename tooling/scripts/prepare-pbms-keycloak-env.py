#!/usr/bin/env python3
"""Use Registry's Keycloak administrator credentials for PBMS when PBMS has defaults.

PBMS and Refugee-Registry share one Keycloak instance. The PBMS template ships
with admin/admin placeholders; those must not override Registry's generated
administrator credentials.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path


def read_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def write_env_values(path: Path, updates: dict[str, str]) -> None:
    # Single-quoted values are safe for both Bash source and Docker Compose's
    # dotenv parser. Registry-generated secrets are hex; reject multiline or
    # quote characters rather than writing an ambiguous .env entry.
    for key, value in updates.items():
        if any(char in value for char in ("'", "\n", "\r")):
            raise ValueError(f"{key} contains characters that cannot safely be written to the PBMS .env file.")

    lines = path.read_text(encoding="utf-8").splitlines() if path.exists() else []
    remaining = set(updates)
    output: list[str] = []
    for line in lines:
        stripped = line.strip()
        key = stripped.split("=", 1)[0].strip() if "=" in stripped and not stripped.startswith("#") else None
        if key in updates:
            output.append(f"{key}='{updates[key]}'")
            remaining.discard(key)
        else:
            output.append(line)
    for key in sorted(remaining):
        output.append(f"{key}='{updates[key]}'")
    path.write_text("\n".join(output) + "\n", encoding="utf-8")
    os.chmod(path, 0o600)


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: prepare-pbms-keycloak-env.py <repositories-directory>", file=sys.stderr)
        return 2

    repositories = Path(sys.argv[1]).resolve()
    registry_env_path = repositories / "Refugee-Registry" / ".env"
    pbms_env_path = repositories / "REFUGEE_PBMS" / ".env"

    registry = read_env(registry_env_path)
    if not pbms_env_path.is_file():
        init_env = repositories / "REFUGEE_PBMS" / "scripts" / "init-env.sh"
        if not init_env.is_file():
            raise FileNotFoundError(f"PBMS environment file and initializer are missing: {pbms_env_path}")
        import subprocess
        subprocess.run([str(init_env)], cwd=init_env.parent, check=True)

    pbms = read_env(pbms_env_path)
    pbms_user = pbms.get("PBMS_KEYCLOAK_ADMIN", "")
    pbms_password = pbms.get("PBMS_KEYCLOAK_ADMIN_PASSWORD", "")

    # Respect an explicitly configured PBMS administrator. Only replace the
    # stock admin/admin template defaults with the shared Registry credentials.
    uses_template_defaults = (
        pbms_user in ("", "admin")
        and pbms_password in ("", "admin", "__CHANGE_ME__")
    )
    if not uses_template_defaults:
        print("[keycloak] PBMS has custom administrator credentials; preserving them.")
        return 0

    registry_user = (
        registry.get("REFUGEE_KEYCLOAK_ADMIN")
        or registry.get("KEYCLOAK_ADMIN")
        or "admin"
    )
    registry_password = (
        registry.get("REFUGEE_KEYCLOAK_ADMIN_PASSWORD")
        or registry.get("KEYCLOAK_ADMIN_PASSWORD")
        or ""
    )
    if not registry_password:
        raise RuntimeError(
            "Registry Keycloak administrator password is missing from Refugee-Registry/.env; "
            "refusing to deploy PBMS with the default admin/admin credentials."
        )

    write_env_values(
        pbms_env_path,
        {
            "PBMS_KEYCLOAK_ADMIN": registry_user,
            "PBMS_KEYCLOAK_ADMIN_PASSWORD": registry_password,
        },
    )
    print("[keycloak] Replaced PBMS template credentials with the shared Registry Keycloak credentials.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"[keycloak] ERROR: {exc}", file=sys.stderr)
        raise SystemExit(1)
