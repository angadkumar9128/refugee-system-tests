import fs from 'node:fs';
import path from 'node:path';
import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { moduleChecklist, type ChecklistItem } from '../checklists/module-checklists';

type CheckResult = ChecklistItem & { status: 'PENDING' | 'PASSED' | 'FAILED' | 'SKIPPED' | 'MANUAL'; durationMs?: number; error?: string };
export default class ModuleChecklistReporter implements Reporter {
  private results: CheckResult[] = moduleChecklist.map(item => ({ ...item, status: item.automated ? 'PENDING' : 'MANUAL' }));
  private outputDir = path.resolve(__dirname, '../../reports/playwright');
  onBegin(_config: FullConfig): void {
    fs.mkdirSync(this.outputDir, { recursive: true });
    fs.writeFileSync(path.join(this.outputDir, 'module-checklist-pre-run.md'), this.renderMarkdown(false));
    fs.writeFileSync(path.join(this.outputDir, 'module-checklist-pre-run.json'), JSON.stringify({ generatedAt: new Date().toISOString(), checks: this.results }, null, 2));
    console.log('\nPre-run module checklist: ' + path.join(this.outputDir, 'module-checklist-pre-run.md'));
  }
  onTestEnd(test: TestCase, result: TestResult): void {
    const match = test.title.match(/\b(?:REG|PBMS|SPAR|BRG|HUB|DASH|CICD)-\d{3}\b/);
    if (!match) return;
    const check = this.results.find(item => item.id === match[0]);
    if (!check) return;
    check.status = result.status === 'passed' ? 'PASSED' : result.status === 'skipped' || result.status === 'interrupted' ? 'SKIPPED' : 'FAILED';
    check.durationMs = result.duration;
    if (result.error?.message) check.error = result.error.message.split('\n')[0].slice(0, 280);
  }
  async onEnd(_result: FullResult): Promise<void> {
    fs.writeFileSync(path.join(this.outputDir, 'module-checklist-results.json'), JSON.stringify({ generatedAt: new Date().toISOString(), summary: this.summary(), checks: this.results }, null, 2));
    fs.writeFileSync(path.join(this.outputDir, 'module-checklist-results.md'), this.renderMarkdown(true));
    console.log('\nModule checklist report: ' + path.join(this.outputDir, 'module-checklist-results.md'));
  }
  private summary() {
    return { total: this.results.length, passed: this.results.filter(x => x.status === 'PASSED').length, failed: this.results.filter(x => x.status === 'FAILED').length, skipped: this.results.filter(x => x.status === 'SKIPPED').length, manual: this.results.filter(x => x.status === 'MANUAL').length, pending: this.results.filter(x => x.status === 'PENDING').length };
  }
  private renderMarkdown(final: boolean): string {
    const s = this.summary();
    const failed = this.results.filter(x => x.status === 'FAILED');
    const lines = [
      '# Refugee System — Module QA Checklist', '',
      'Generated: ' + new Date().toISOString(), '',
      final ? '**Results:** ' + s.passed + ' passed · ' + s.failed + ' failed · ' + s.skipped + ' skipped · ' + s.manual + ' manual · ' + s.pending + ' not run' : '**Pre-run checklist:** generated before tests start.',
      '', '| ID | Module | Area | Check | Status |', '|---|---|---|---|---|',
      ...this.results.map(x => '| ' + x.id + ' | ' + x.module + ' | ' + x.area + ' | ' + x.description.replace(/\|/g, '/') + ' | ' + x.status + ' |'),
      '', '## Manual / gated checks', '',
      ...this.results.filter(x => x.status === 'MANUAL').map(x => '- **' + x.id + ' — ' + x.module + ':** ' + (x.reason ?? 'Requires a dedicated test environment.')),
      '', '## Failed checks', '',
      ...(failed.length ? failed.map(x => '- **' + x.id + ':** ' + (x.error ?? 'See Playwright HTML report and trace.')) : ['- None recorded.']),
      '', '## Artifacts', '', '- HTML report: qa/reports/playwright-html/', '- JUnit XML: qa/reports/playwright-junit.xml', '- Screenshots, videos and traces: qa/artifacts/playwright/', '- Checklist JSON: qa/reports/playwright/module-checklist-results.json',
      '', '> MANUAL is not a pass. It remains gated until safe test data, credentials or an isolated environment is available.', '',
    ];
    return lines.join('\n');
  }
}
