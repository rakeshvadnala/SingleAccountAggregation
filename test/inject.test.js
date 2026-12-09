// node test/inject.test.js — runs ui/js/inject.js against a minimal fake of the accounts table
const assert = require('assert'), fs = require('fs'), path = require('path');
function el(cls = '', text = '') {
  const n = { className: cls, textContent: text, children: [], attrs: {}, colSpan: 6,
    appendChild(c) { this.children.push(c); if (this.cells) this.cells.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; },
    querySelector() { return null; } };
  n.classList = { contains: c => n.className.split(' ').includes(c) };
  return n;
}
const header = el(); header.cells = [el()]; header.querySelector = s => s === 'th' ? header.cells[0] : null;
const status = el('lcmDisabled', 'Disabled'), date = el('', 'Oct 23, 2026');
const name = el('', 'Albert.Woods'), icons = el(), statusCell = el();
icons.previousElementSibling = name; statusCell.previousElementSibling = icons;
statusCell.querySelector = () => status;
const row = el('even'); row.cells = [el(), el(), name, icons, statusCell, date];
row.querySelector = s => s === 'input.displayButtonMarker' ? { id: 'abc123' } : s === 'a.disclosure' ? el('', 'HRMS Feed') : null;
const skip = el('skip'); skip.cells = [el()];
const table = el(); table.rows = [header, row, skip];
let xhr;
global.document = { getElementById: () => table, createElement: () => el(), documentElement: {} };
global.MutationObserver = class { constructor(f) { this.f = f; } observe() {} };
global.PluginHelper = { getPluginRestUrl: p => '/x/' + p, getCsrfToken: () => 't' };
global.XMLHttpRequest = class { constructor() { xhr = this; this.h = {}; } open(m, u) { this.url = u; } setRequestHeader(k, v) { this.h[k] = v; } send() {} };
const src = fs.readFileSync(path.join(__dirname, '../ui/js/snippets/inject.js'), 'utf8');
eval(src); eval(src); // second run must not duplicate the column
assert.strictEqual(header.cells.length, 2);
assert.strictEqual(row.cells.length, 7);
assert.strictEqual(skip.cells[0].colSpan, 7);
const [button, message] = row.cells[6].children;
assert.strictEqual(button.type, 'button');
assert.strictEqual(button.attrs['aria-label'], 'Refresh HRMS Feed account Albert.Woods from the target system');
const reply = (code, body) => { button.onclick(); assert(button.disabled); Object.assign(xhr, { readyState: 4, status: code, responseText: body }); xhr.onreadystatechange(); assert(!button.disabled); };
reply(200, '{"success":false,"message":"Account not found on target"}');
assert(message.className.includes('saa-err') && date.textContent === 'Oct 23, 2026');
reply(403, '<html>'); assert(message.textContent.includes('403'));
reply(200, '{"success":true,"lastRefresh":"Nov 26, 2026","status":"Active"}');
assert.strictEqual(xhr.url, '/x/SingleAccountAggregation/links/abc123');
assert.strictEqual(xhr.h['X-XSRF-TOKEN'], 't');
assert.deepStrictEqual([date.textContent, status.textContent, status.className], ['Nov 26, 2026', 'Active', 'lcmActive']);
console.log('inject.js ok');
