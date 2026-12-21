export type ChecklistItem = {
  id: string;
  module: 'Registry' | 'PBMS' | 'SPAR' | 'G2P Bridge' | 'Staff Portal Hub' | 'Dashboard' | 'CI/CD Monitor';
  area: string;
  description: string;
  automated: boolean;
  reason?: string;
};

export const moduleChecklist: ChecklistItem[] = [
  { id: 'REG-001', module: 'Registry', area: 'Staff API', description: 'Registry Staff API health', automated: true },
  { id: 'REG-002', module: 'Registry', area: 'Master Data', description: 'Master Data API health', automated: true },
  { id: 'REG-003', module: 'Registry', area: 'IAM', description: 'IAM Staff API health', automated: true },
  { id: 'REG-004', module: 'Registry', area: 'Workflow', description: 'AWE health', automated: true },
  { id: 'REG-005', module: 'Registry', area: 'ID Generator', description: 'ID Generator health', automated: true },
  { id: 'REG-006', module: 'Registry', area: 'Identity', description: 'Keycloak refugee realm OIDC metadata', automated: true },
  { id: 'REG-007', module: 'Registry', area: 'Staff UI', description: 'Staff UI redirects to Keycloak sign-in', automated: true },
  { id: 'REG-008', module: 'Registry', area: 'Authenticated workflows', description: 'Staff login, RBAC, refugee registration, editing, search and documents', automated: false, reason: 'Requires role-specific authenticated sessions and isolated test data.' },
  { id: 'REG-009', module: 'Registry', area: 'Data integrity', description: 'Register tabs, codelists, household validation and persistence', automated: false, reason: 'Requires isolated synthetic records and database-level verification.' },
  { id: 'REG-010', module: 'Registry', area: 'Intake', description: 'Staff opens submissions, creates a blank Refugee Intake and verifies form shell', automated: true },
  { id: 'REG-011', module: 'Registry', area: 'Intake lifecycle', description: 'Field validation, save/resume, submit, AWE approve/reject and RF register update', automated: false, reason: 'Run only after the fresh blank-form workflow is verified; business writes require unique run IDs and reconciliation.' },
  { id: 'PBMS-001', module: 'PBMS', area: 'Staff API', description: 'PBMS Staff API health', automated: true },
  { id: 'PBMS-002', module: 'PBMS', area: 'API contract', description: 'PBMS Staff API OpenAPI document', automated: true },
  { id: 'PBMS-003', module: 'PBMS', area: 'Odoo UI', description: 'Odoo login page loads', automated: true },
  { id: 'PBMS-004', module: 'PBMS', area: 'Odoo UI', description: 'Odoo login form controls and application identity', automated: true },
  { id: 'PBMS-005', module: 'PBMS', area: 'Authentication and RBAC', description: 'Odoo SSO, role menus and approval permissions', automated: false, reason: 'Requires role-specific identities and approval separation.' },
  { id: 'PBMS-006', module: 'PBMS', area: 'Program management', description: 'Programs, eligibility and entitlement rules', automated: false, reason: 'Requires dedicated synthetic programme data and cleanup.' },
  { id: 'PBMS-007', module: 'PBMS', area: 'Beneficiary management', description: 'Registry integration, enrolment, cycle and status workflows', automated: false, reason: 'Requires controlled test beneficiaries.' },
  { id: 'PBMS-008', module: 'PBMS', area: 'Disbursement UI', description: 'Disbursement tabs, status refresh and envelope funds summary', automated: false, reason: 'Requires a synthetic disbursement cycle.' },
  { id: 'PBMS-009', module: 'PBMS', area: 'Audit and integration', description: 'Approval audit trail and PBMS-to-Bridge integration', automated: false, reason: 'Persistent financial workflow; must use isolated test records and reconcile final state.' },
  { id: 'SPAR-001', module: 'SPAR', area: 'Mapper API', description: 'SPAR Mapper API health', automated: true },
  { id: 'SPAR-002', module: 'SPAR', area: 'Mapper contract', description: 'Mapper OpenAPI link, resolve, update and unlink routes', automated: true },
  { id: 'SPAR-003', module: 'SPAR', area: 'Beneficiary API', description: 'SPAR Beneficiary Portal API health', automated: true },
  { id: 'SPAR-004', module: 'SPAR', area: 'Beneficiary contract', description: 'Beneficiary Portal OpenAPI document', automated: true },
  { id: 'SPAR-005', module: 'SPAR', area: 'Mapper lifecycle', description: 'Synthetic link, duplicate rejection, resolve, update and unlink', automated: true },
  { id: 'SPAR-006', module: 'SPAR', area: 'Beneficiary portal', description: 'Beneficiary authentication, account view and financial-address journeys', automated: false, reason: 'Requires dedicated synthetic beneficiary credentials.' },
  { id: 'SPAR-007', module: 'SPAR', area: 'API documentation UI', description: 'Mapper and Beneficiary Swagger documentation render', automated: true },
  { id: 'BRG-001', module: 'G2P Bridge', area: 'Partner API', description: 'Bridge Partner API health', automated: true },
  { id: 'BRG-002', module: 'G2P Bridge', area: 'Example Bank API', description: 'Example Bank Simulator health', automated: true },
  { id: 'BRG-003', module: 'G2P Bridge', area: 'Partner contract', description: 'Bridge disbursement, status, control and MT940 routes', automated: true },
  { id: 'BRG-004', module: 'G2P Bridge', area: 'Bank contract', description: 'Example Bank funds, blocking, payment and statement routes', automated: true },
  { id: 'BRG-005', module: 'G2P Bridge', area: 'Validation', description: 'Malformed partner requests are rejected', automated: true },
  { id: 'BRG-006', module: 'G2P Bridge', area: 'Payment lifecycle', description: 'Envelope, SPAR resolution, bank dispatch, worker processing and MT940 reconciliation', automated: false, reason: 'Persistent financial workflow; requires a disposable or explicitly approved test ledger.' },
  { id: 'BRG-007', module: 'G2P Bridge', area: 'API documentation UI', description: 'Bridge and Example Bank Swagger documentation render', automated: true },
  { id: 'HUB-001', module: 'Staff Portal Hub', area: 'Launcher UI', description: 'Portal shell and six configured application tiles render', automated: true },
  { id: 'HUB-002', module: 'Staff Portal Hub', area: 'Navigation', description: 'Application tile destinations use valid HTTP(S) URLs', automated: true },
  { id: 'DASH-001', module: 'Dashboard', area: 'Aggregate API', description: 'Registry, PBMS and Bridge KPI/chart endpoints return valid PII-safe JSON', automated: true },
  { id: 'DASH-002', module: 'Dashboard', area: 'Registry UI', description: 'Registry dashboard UI and health endpoint render', automated: true },
  { id: 'DASH-003', module: 'Dashboard', area: 'PBMS UI', description: 'PBMS dashboard UI and health endpoint render', automated: true },
  { id: 'DASH-004', module: 'Dashboard', area: 'Bridge UI', description: 'Bridge dashboard UI and health endpoint render', automated: true },
  { id: 'CICD-001', module: 'CI/CD Monitor', area: 'Report viewer', description: 'Configured published report viewer renders workflow status content', automated: false, reason: 'CI/CD Monitor is a report-generation workflow, not a local browser app; set CI_MONITOR_REPORT_URL only when a report viewer exists.' },
];
