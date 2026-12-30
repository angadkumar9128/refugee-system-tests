# Instructions for AI coding agents working in REFUGEE-SYSTEM

Before making changes, read:
- docs/AI_HANDOVER/START_HERE.md
- docs/AI_HANDOVER/ARCHITECTURE_AND_REPOSITORIES.md
- docs/AI_HANDOVER/LOCAL_ENVIRONMENT_AND_PORTS.md
- docs/AI_HANDOVER/OPERATIONS_AND_SAFETY.md
- docs/AI_HANDOVER/QA_PROGRESS_AND_OPEN_ISSUES.md

Then inspect live Git branches/status, Docker containers and relevant repository READMEs. The handover is a dated snapshot; current runtime/source state takes precedence after verification.

## Required safeguards

- Application repositories use develop; CI-CD-Monitor alone uses main.
- Do not discard, overwrite, reset or silently stash user changes.
- Do not edit application source or fix defects unless the user explicitly asks.
- Preserve .env files, database volumes and seeded records.
- Never use docker compose down -v, destructive reset scripts, volume pruning or git reset --hard as routine troubleshooting.
- Use synthetic test data only. No real payments; use the Example Bank simulator.
- Keep Keycloak, CSRF and RBAC protections enabled.
- Never write passwords, tokens, client secrets or real beneficiary PII into committed files.
- Update docs/AI_HANDOVER/QA_PROGRESS_AND_OPEN_ISSUES.md after significant QA work, clearly separating confirmed defects, observations, blockers and tests not run.
- Update LOCAL_ENVIRONMENT_AND_PORTS.md when ports, database mappings or runtime health are re-verified.
- Ask before committing, pushing, deleting, resetting or making persistent business-data changes.

## Fix log (required)

After fixing any issue, record it in docs/AI_HANDOVER/QA_PROGRESS_AND_OPEN_ISSUES.md: date, symptom, cause (mark if inferred), files or settings changed, rollback, what was verified and what was not tested. Never include secrets.
