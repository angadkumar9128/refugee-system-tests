# Registry QA

Files:
- REGISTRY_E2E_CHECKLIST.md — full functional and negative-test matrix.
- REGISTRY_BUG_REPORT.md — findings, blockers and developer handoff notes.
- test_domain_validation.py — non-persistent backend domain-validation tests.

## Run backend validation tests

From WSL workspace root:

    docker cp qa/registry/test_domain_validation.py refugee-registry-staff-api-1:/tmp/test_domain_validation.py
    docker exec refugee-registry-staff-api-1 python /tmp/test_domain_validation.py

Expected current result: 20 tests passed. The tests run against the installed Registry domain code in the running staff-api container and do not create or modify database records.

## Full authenticated UI E2E status

The complete browser workflow is not yet executed. Registry API CSRF protection correctly rejects raw POST requests without the authenticated session token. The remote execution safety layer also prevented credentials from being passed into the test process. Do not disable CSRF or authentication to work around this.

Before a full Playwright run, the test runner must receive the local QA account credentials securely as environment variables (not committed to Git, not added to a file, and not printed in logs). Required roles:
- registrar account for creating drafts and submitting forms
- approver account for approval/rejection
- Keycloak admin only if account/configuration troubleshooting is necessary

The five planned profiles and expected workflows are in the checklist. Keep all test data synthetic and prefix it with PWQA plus a unique run identifier. Do not delete or reset database volumes.


## Latest Registry QA continuation — 2026-12-09

- Registry upstream develop updated to 0b879a9.
- Rebuilt and recreated staff-api, staff-ui, celery-worker and celery-beat; all healthy.
- Built the new program-sync image but did not start it because the configured PBMS /programs endpoint returns HTTP 404.
- Playwright smoke: 7/7 passed.
- Backend domain validation: 20/20 passed.
- Intake seed baseline: one form, one tab, nine sections; existing submissions preserved.
- Authenticated submission/approval and five synthetic records remain blocked by the configured Keycloak staff credential failure.
- See REGISTRY_E2E_TEST_RESULTS.md and REGISTRY_BUG_REPORT.md.

- Final build also included bootstrap-core, mds-seed and db-seed images (built, not executed).
- After the final build, staff-api, staff-ui, celery-worker and celery-beat were recreated again and all four are healthy.
- Post-final-recreate regression rerun: Playwright 7/7 and backend validation 20/20 passed.

- Final read-only submission audit: 28 total (27 DRAFT/PENDING, 1 FINAL/APPROVED). Two additional incomplete duplicate-fingerprint drafts appeared during the QA window; tracked as REG-DRAFT-001 and preserved for investigation. No intentional PWQA records were submitted.

- New finding REG-INT-002: the UASC register/history/intake models were omitted from the Registry staff-api startup migration, leaving g2p_intake_form_uasc_childs missing and causing save_intake_form_submission to raise UndefinedTableError. Applied a local-only app.py fix, rebuilt/recreated staff-api, and verified all three UASC tables now exist; /ping healthy, 20/20 backend validation and 7/7 Registry Playwright smoke rerun passed.
- Important: authenticated Next-button, save/reopen, submit, approval/rejection and five-record E2E are still NOT RUN. The local fix is not yet verified by a real authenticated browser submission. The app.py change is uncommitted and must be reviewed/committed by the development team upstream.
