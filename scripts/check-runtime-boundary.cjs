'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const metadata = JSON.parse(fs.readFileSync(path.join(root, 'code-oss/.build/devflow-workbench-meta.json'), 'utf8'));
const inputs = Object.keys(metadata.inputs);
const forbidden = inputs.filter(file =>
	/\/contrib\/(chat|inlineChat|mcp|speech)\/(browser|electron-browser)\//.test(file)
	|| /\/contrib\/(remoteTunnel|editTelemetry)\/.*\.contribution\.ts$/.test(file)
	|| /\/api\/browser\/mainThread(Chat|LanguageModels|LanguageModelTools|Mcp|Speech|Ai|Embeddings)/.test(file)
);
assert.deepEqual(forbidden, [], 'Disabled feature implementations must not enter the desktop workbench dependency graph');
for (const required of ['mainThreadDisabledFeatures', 'mainThreadTerminalService', 'mainThreadCommands', 'mainThreadExtensionService', 'mainThreadWebviewManager']) {
	assert.ok(inputs.some(file => file.endsWith('/api/browser/' + required + '.ts')), 'Missing required extension API boundary: ' + required);
}
const output = Object.entries(metadata.outputs).find(([file]) => file.endsWith('/workbench.desktop.main.js'));
assert.ok(output, 'Missing desktop workbench output');
// NLS post-processing changes the bundle after esbuild produces its metadata.
const bytes = fs.statSync(path.resolve(root, 'code-oss', output[0])).size;
assert.ok(bytes < 27000000, 'Workbench exceeds the reviewed 27 MB budget');
console.log('PASS: local runtime boundary; desktop workbench ' + bytes.toLocaleString('en-US') + ' bytes');
