// Monthly check of every tool in src/data/tools.json: does the site still load, and did
// the amounts on its pricing page change since the last run? It never edits prices itself.
// It writes a report for a person to review. Sites that refuse automated visits are listed, not bypassed.
//
// Usage: npm i --no-save playwright-core && node scripts/check-tools.mjs [tool-id ...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const SNAPSHOT = 'src/data/price-snapshot.json';
const REPORT = 'price-report.md';
const only = process.argv.slice(2);
const tools = JSON.parse(readFileSync('src/data/tools.json', 'utf8')).filter((t) => !only.length || only.includes(t.id));
const previous = existsSync(SNAPSHOT) ? JSON.parse(readFileSync(SNAPSHOT, 'utf8')) : {};
const next = { ...previous };
const changed = [];
const dead = [];
const manual = [];

const amounts = (text) =>
  [...new Set((text.match(/(?:[$€£]\s?\d[\d.,]*|\d[\d.,]*\s?[€£])/g) ?? []).map((s) => s.replace(/\s/g, '').replace(/[.,]$/, '')))].sort();

const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function visit(url) {
  const context = await browser.newContext({ locale: 'en-US' });
  try {
    const page = await context.newPage();
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(3000);
    return { status: response?.status() ?? 0, text: await page.evaluate(() => document.body.innerText) };
  } catch (error) {
    return { status: 0, text: '', error: error.message.split('\n')[0] };
  } finally {
    await context.close();
  }
}

const gone = (r) => r.status === 404 || r.status === 410 || /ERR_NAME_NOT_RESOLVED/.test(r.error ?? '');

const queue = [...tools];
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let tool; (tool = queue.shift()); ) {
      const [home, pricing] = [await visit(tool.url), await visit(tool.pricingUrl)];
      if (gone(home)) dead.push(`- **${tool.name}**: site not found: ${tool.url}`);
      if (gone(pricing)) {
        dead.push(`- **${tool.name}**: pricing page not found: ${tool.pricingUrl}`);
        continue;
      }
      const found = amounts(pricing.text);
      if (pricing.status !== 200 || !found.length) {
        manual.push(`- **${tool.name}**: ${tool.pricingUrl}`);
        continue;
      }
      const old = previous[tool.id];
      if (old && old.join() !== found.join()) {
        const added = found.filter((x) => !old.includes(x));
        const removed = old.filter((x) => !found.includes(x));
        changed.push(
          `- **${tool.name}** (on our site: "${tool.price}")\n  - New on the page: ${added.join(', ') || 'nothing'}\n  - No longer there: ${removed.join(', ') || 'nothing'}\n  - ${tool.pricingUrl}`,
        );
      }
      next[tool.id] = found;
    }
  }),
);
await browser.close();

const section = (title, lines) => (lines.length ? `## ${title}\n\n${lines.sort().join('\n')}\n\n` : '');
const report =
  section('Prices may have changed', changed) +
  section('Pages that no longer exist', dead) +
  section('Could not be read automatically, check by hand', manual) +
  'Update `price`, `priceNote` and `checked` in `src/data/tools.json` after checking.\n';

writeFileSync(SNAPSHOT, JSON.stringify(Object.fromEntries(Object.entries(next).sort()), null, 2) + '\n');
writeFileSync(REPORT, report);
console.log(report);
console.log(`Read ${tools.length} tools: ${changed.length} changed, ${dead.length} missing pages, ${manual.length} to check by hand.`);
