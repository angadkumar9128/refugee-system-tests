# Operations, Startup, QA Commands and Safety

## Startup order

Use current upstream scripts and check each README after updates. Documented order:
1. Registry
2. SPAR
3. PBMS
4. G2P Bridge
5. Refugee Dashboard
6. Staff Portal Hub (standalone Vite app)

Example commands:

    cd /home/kumar/REFUGEE-SYSTEM/repositories/Refugee-Registry
    ./scripts/up.sh

    cd /home/kumar/REFUGEE-SYSTEM/repositories/Refugee-SPAR
    ./scripts/up.sh
    SEED_FROM_FIXTURE=true ./scripts/seed-demo.sh

    cd /home/kumar/REFUGEE-SYSTEM/repositories/REFUGEE_PBMS
    ./scripts/up.sh
    ./scripts/seed-programs.sh

    cd /home/kumar/REFUGEE-SYSTEM/repositories/Refugee-G2P-Bridge
    ./scripts/up.sh
    ./scripts/seed-demo.sh

    cd /home/kumar/REFUGEE-SYSTEM/repositories/Refugee-Dashboard
    ./scripts/up.sh

    cd /home/kumar/REFUGEE-SYSTEM/repositories/Staff-Portal-Hub/Portal_hub
    npm ci
    npm run dev -- --host 127.0.0.1 --port 5173

Do not rerun seed commands blindly against populated databases. Inspect the script and current DB state first. Registry automation uses LOAD_SAMPLE_DATA=false to avoid adding another demo dataset.

## Root QA workspace commands

From /home/kumar/REFUGEE-SYSTEM:

    make help
    make audit
    make test-python
    make test-playwright
    make test-playwright-list
    make pbms-status
    make pbms-logs

PBMS Make targets:
- make pbms-up — invokes PBMS scripts/up.sh.
- make pbms-status — displays PBMS Compose status.
- make pbms-logs — tails PBMS logs.
- make pbms-down — stops PBMS containers while preserving volumes.

Staff Portal Hub:

    cd /home/kumar/REFUGEE-SYSTEM/repositories/Staff-Portal-Hub/Portal_hub
    npm ci
    npm run build
    npm run lint

Playwright uses one local worker and a 120-second test timeout because parallel browser runs overloaded the local stack. Test endpoints/credentials come from ignored local environment files; never hardcode secrets in test source.

## Source synchronization and automatic rebuild

Root command:

    cd /home/kumar/REFUGEE-SYSTEM
    make sync-upstream

The sync script fetches and fast-forwards each source checkout's configured branch. It temporarily stashes and reapplies local modifications. Conflicts should stop safely; never force-reset to resolve them.

GitHub workflow: .github/workflows/daily-upstream-sync.yml
- Schedule: 05:00 UTC = 10:30 AM Asia/Kolkata.
- Also supports manual workflow_dispatch.
- Uses a self-hosted Linux runner labelled wsl, installed under /home/kumar/actions-runner.
- Windows Task Scheduler task: REFUGEE-SYSTEM GitHub Runner; configured to start at Windows logon and daily around 10:25 AM local time.
- Computer and Windows user session must be available. GitHub may delay scheduled jobs; dispatch manually for immediate sync/deploy.
- Workflow syncs local source checkouts and rebuilds/restarts affected local stacks. It does not push to upstream organization repositories.
- Registry/PBMS/SPAR/Bridge changes rebuild affected consumers including Bridge/dashboards; Dashboard changes rebuild dashboard stack; Staff Portal Hub changes run npm build/lint and reconcile Keycloak SSO; CI-CD-Monitor is reporting-only.
- Database volumes and local .env files are preserved.

## Docker and data safety

Never run as routine troubleshooting:
- docker compose down -v
- docker volume prune or docker system prune --volumes
- repository scripts/reset.sh
- git reset --hard, force-push, deleting/replacing user files
- database drop/truncate or blind seed reruns

Use each repository's documented down.sh when stopping a stack; it is intended to preserve volumes. Inspect migrations/seeds before execution. Rebuilding images/containers does not require deleting database volumes.

## QA execution rules

- User prefers concise, step-by-step manual screen walkthroughs, one action at a time.
- Begin with read-only inspection. Ask for one screenshot/result at a time.
- Do not create additional Registry beneficiaries without explicit request.
- Use synthetic data only; avoid real PII.
- Distinguish draft, submitted/final, approved, eligible, enrolled, payment-ready, approved-for-payment, disbursed and reconciled statuses.
- No real transfers. Use local Example Bank simulator and stop before external/production payment.
- Capture exact page/menu, steps, input, actual result, expected result, role, timestamp, synthetic reference ID, screenshot and API response where possible.
- Do not retry business write actions blindly. Submit/approve/reject should be single-shot; verify persisted state before retry.
- Do not treat unauthenticated API 403 due to missing CSRF as a defect. Keep security controls enabled.

## Defect report template

For every confirmed defect capture:
- Bug ID/title
- Module/page/API and environment
- Severity and reproducibility
- Preconditions and role
- Exact steps and synthetic test data
- Expected result and actual result
- Evidence: screenshot, trace, request/response, logs
- Synthetic record/reference ID
- Whether data persisted or mutated
- Suggested owner/action

Use statuses: CONFIRMED, OBSERVED / NEEDS REPRODUCTION, REVIEW ONLY, BLOCKED, NOT RUN, FIXED LOCALLY / NOT UPSTREAM, VERIFIED END-TO-END.
