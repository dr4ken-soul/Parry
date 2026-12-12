// Poll a GitHub Actions run and print its step-level progress.
//
// Usage: node scripts/watch-run.mjs [run_id]
// Without an id, the most recent run for the workflow is used.
import { existsSync, readFileSync } from 'node:fs';

const TOKEN_ENV = 'GITHUB_TOKEN';
const TOKEN_FILE = '/root/.hermes/skills/github-sandbox-auth/assets/token';
const token = process.env[TOKEN_ENV]?.trim()
  || (existsSync(TOKEN_FILE) ? readFileSync(TOKEN_FILE, 'utf8').trim() : '');
if (!token) {
  console.error(`Set ${TOKEN_ENV} to a token with repository access.`);
  process.exit(2);
}
const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };

const runId = process.argv[2];
let target = runId;
if (!target) {
  const list = await (await fetch('https://api.github.com/repos/dr4ken-soul/Parry/actions/runs', { headers })).json();
  target = list.workflow_runs?.[0]?.id;
}
if (!target) { console.error('no run id'); process.exit(1); }

const seen = new Set();
for (;;) {
  const detail = await (await fetch(`https://api.github.com/repos/dr4ken-soul/Parry/actions/runs/${target}`, { headers })).json();
  const jobs = await (await fetch(`https://api.github.com/repos/dr4ken-soul/Parry/actions/runs/${target}/jobs`, { headers })).json();
  for (const job of jobs.jobs ?? []) {
    console.log(`job: ${job.name} — ${job.status}/${job.conclusion ?? '-'}`);
    for (const step of job.steps ?? []) {
      const key = `${step.number}:${step.status}:${step.conclusion}`;
      if (!seen.has(key)) {
        seen.add(key);
        console.log(`  step ${step.number} ${step.name}: ${step.status}/${step.conclusion ?? '-'}`);
      }
    }
  }
  console.log(`run: ${detail.status}/${detail.conclusion ?? '-'} ${detail.html_url}`);
  if (detail.status === 'completed') {
    console.log('DONE');
    process.exit(detail.conclusion === 'success' ? 0 : 1);
  }
  await new Promise((resolve) => setTimeout(resolve, 30000));
}
