from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
EXPECTED_REPOSITORIES = {
    "REFUGEE_PBMS": "develop",
    "Refugee-Registry": "develop",
    "Refugee-G2P-Bridge": "develop",
    "Refugee-SPAR": "develop",
    "Refugee-Dashboard": "develop",
    "Staff-Portal-Hub": "develop",
    "CI-CD-Monitor": "main",
}


def test_all_organization_repositories_are_checked_out_on_expected_branches():
    for repository, expected_branch in EXPECTED_REPOSITORIES.items():
        checkout = ROOT / "repositories" / repository
        assert (checkout / ".git").is_dir(), f"Missing checkout: {repository}"
        result = subprocess.run(
            ["git", "-C", str(checkout), "branch", "--show-current"],
            check=True, capture_output=True, text=True,
        )
        assert result.stdout.strip() == expected_branch, repository


def test_qa_layers_are_ready_for_extension():
    for relative_path in (
        "qa/playwright/tests/smoke",
        "qa/playwright/tests/api",
        "qa/playwright/tests/e2e",
        "qa/integration",
        "qa/contract",
        "qa/security",
        "qa/performance",
        "qa/fixtures",
        "qa/test-data/synthetic",
        "qa/reports",
        "qa/artifacts",
    ):
        assert (ROOT / relative_path).is_dir()


def test_daily_sync_workflow_and_script_exist():
    assert (ROOT / ".github/workflows/daily-upstream-sync.yml").is_file()
    assert (ROOT / "tooling/scripts/sync-upstream-repositories.sh").is_file()
