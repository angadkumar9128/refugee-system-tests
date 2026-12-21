# Registry synthetic QA cohort — 2026-12-15

All data is fictional and QA-only. No real beneficiary data is included.

- valid_cohort.json: 100 varied records in the nine intake sections.
- valid_cohort_summary.csv: QA IDs and scenario summary.
- invalid_validation_cases.json: 39 negative/policy-review inputs; never persist these.
- field_validation_matrix.csv: 51 visible intake fields and validation notes.
- cohort_summary.json: distributions and planned workflow buckets.

Workflow plan: 60 approve, 10 reject, 10 pending approval, 10 pending verification, 10 draft. Only approved records should sync to downstream PBMS/SPAR. Registry programme enrolment is left empty so PBMS enrolment can be tested independently.

Safety: use the application intake API/UI only; do not INSERT directly into PostgreSQL; do not persist invalid test cases; require maker-checker separation; no real payment actions.
