.PHONY: help audit sync-upstream test-python test-playwright test-playwright-list pbms-up pbms-status pbms-logs pbms-down

help:
	@printf '%s\n' 'audit               - show repository branches and working-tree status' 'sync-upstream       - safely fetch and fast-forward all seven source repositories' 'test-python         - run workspace Python QA tests' 'test-playwright     - run Playwright tests' 'test-playwright-list - list discovered Playwright tests' 'pbms-up             - start/upgrade the PBMS stack using its current upstream script' 'pbms-status         - show PBMS Compose service status' 'pbms-logs           - tail PBMS logs' 'pbms-down           - stop PBMS containers but preserve volumes'

audit:
	@bash tooling/scripts/repo-status.sh

sync-upstream:
	@bash tooling/scripts/sync-upstream-repositories.sh

test-python:
	@bash tooling/scripts/run-python-tests.sh

test-playwright:
	@bash tooling/scripts/run-playwright.sh

test-playwright-list:
	@cd qa/playwright && npx playwright test --list

pbms-up:
	@cd repositories/REFUGEE_PBMS && ./scripts/up.sh

pbms-status:
	@cd repositories/REFUGEE_PBMS && docker compose ps

pbms-logs:
	@cd repositories/REFUGEE_PBMS && ./scripts/logs.sh

pbms-down:
	@cd repositories/REFUGEE_PBMS && ./scripts/down.sh
