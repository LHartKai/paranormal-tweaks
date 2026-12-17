import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("condition mapping ApplicationV2 template has exactly one root element", async () => {
  const template = await readFile(
    new URL("../templates/condition-status-mapping.hbs", import.meta.url),
    "utf8",
  );

  assert.match(template, /^\s*<div class="pt-condition-status-mapping-shell">/);
  assert.match(template, /<style>[\s\S]*?<\/style>/);
  assert.match(template, /<form class="pt-condition-status-mapping">/);
  assert.match(template.trimEnd(), /<\/div>$/);
  assert.equal((template.match(/<div class="pt-condition-status-mapping-shell">/g) ?? []).length, 1);
  assert.match(template, /\.pt-condition-status-mapping__list\s*\{[\s\S]*?overflow-y:\s*auto;/);
  assert.doesNotMatch(template, /fa-chevron-down/);
  assert.match(template, /data-status-search/);
  assert.match(template, /role="combobox"/);
  assert.match(template, /role="listbox"/);
  assert.match(template, /data-condition-id=/);
  assert.doesNotMatch(template, /<select[^>]*data-condition-id/);
});
