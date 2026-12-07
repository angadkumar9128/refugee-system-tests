from __future__ import annotations

import importlib.util
import os
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "prepare-pbms-keycloak-env.py"
SPEC = importlib.util.spec_from_file_location("prepare_pbms_keycloak_env", SCRIPT)
assert SPEC and SPEC.loader
HELPER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(HELPER)


class PreparePbmsKeycloakEnvTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.repositories = Path(self.temp.name) / "repositories"
        self.registry = self.repositories / "Refugee-Registry"
        self.pbms = self.repositories / "REFUGEE_PBMS"
        self.registry.mkdir(parents=True)
        self.pbms.mkdir(parents=True)
        (self.registry / ".env").write_text(
            "REFUGEE_KEYCLOAK_ADMIN=admin\n"
            "REFUGEE_KEYCLOAK_ADMIN_PASSWORD=registry-generated-secret\n",
            encoding="utf-8",
        )
        (self.pbms / ".env").write_text(
            "PBMS_KEYCLOAK_ADMIN=admin\n"
            "PBMS_KEYCLOAK_ADMIN_PASSWORD=admin\n"
            "PBMS_DB_PASSWORD=keep-this-value\n",
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.temp.cleanup()

    def test_replaces_default_credentials_and_restricts_file_permissions(self) -> None:
        original_argv = sys.argv
        try:
            sys.argv = [str(SCRIPT), str(self.repositories)]
            self.assertEqual(HELPER.main(), 0)
        finally:
            sys.argv = original_argv

        values = HELPER.read_env(self.pbms / ".env")
        self.assertEqual(values["PBMS_KEYCLOAK_ADMIN"], "admin")
        self.assertEqual(values["PBMS_KEYCLOAK_ADMIN_PASSWORD"], "registry-generated-secret")
        self.assertEqual(values["PBMS_DB_PASSWORD"], "keep-this-value")
        self.assertEqual(os.stat(self.pbms / ".env").st_mode & 0o777, 0o600)

    def test_preserves_explicit_custom_pbms_credentials(self) -> None:
        (self.pbms / ".env").write_text(
            "PBMS_KEYCLOAK_ADMIN=pbms-admin\n"
            "PBMS_KEYCLOAK_ADMIN_PASSWORD=custom-pbms-secret\n",
            encoding="utf-8",
        )
        original_argv = sys.argv
        try:
            sys.argv = [str(SCRIPT), str(self.repositories)]
            self.assertEqual(HELPER.main(), 0)
        finally:
            sys.argv = original_argv

        values = HELPER.read_env(self.pbms / ".env")
        self.assertEqual(values["PBMS_KEYCLOAK_ADMIN"], "pbms-admin")
        self.assertEqual(values["PBMS_KEYCLOAK_ADMIN_PASSWORD"], "custom-pbms-secret")

    def test_fails_safely_when_registry_password_is_missing(self) -> None:
        (self.registry / ".env").write_text("REFUGEE_KEYCLOAK_ADMIN=admin\n", encoding="utf-8")
        original_argv = sys.argv
        try:
            sys.argv = [str(SCRIPT), str(self.repositories)]
            with self.assertRaises(RuntimeError):
                HELPER.main()
        finally:
            sys.argv = original_argv

        values = HELPER.read_env(self.pbms / ".env")
        self.assertEqual(values["PBMS_KEYCLOAK_ADMIN_PASSWORD"], "admin")


if __name__ == "__main__":
    unittest.main()
