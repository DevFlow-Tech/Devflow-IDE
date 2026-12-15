'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const extensionPath = process.argv[2] || path.join(__dirname, '../code-oss/extensions/devflow-core/extension.js');

function fixture() {
 const listeners = { shell: new Set(), close: new Set() };
 const event = name => callback => { listeners[name].add(callback); return { dispose: () => listeners[name].delete(callback) }; };
 const uri = fsPath => ({ fsPath, scheme: 'file', toString: () => 'file://' + fsPath });
 const first = uri('/fixture/first project');
 const second = uri('/fixture/second project');
 const sent = [];
 const terminals = [];
 const vscode = {
  Uri: { joinPath: (root, name) => uri(root.fsPath + '/' + name) },
  workspace: { workspaceFolders: [{ uri: first }], fs: {
   readFile: async () => Buffer.from('{"scripts":{"test":"first-project-test"}}'),
   stat: async () => { throw new Error('No lockfile'); }
  } },
  window: { terminals,
   showInformationMessage: () => {},
   onDidChangeTerminalShellIntegration: event('shell'), onDidCloseTerminal: event('close'),
   createTerminal: options => {
    const terminal = { show() {}, sendText: command => sent.push({ command, cwd: options.cwd.fsPath }), dispose() {
     const index = terminals.indexOf(terminal);
     if (index !== -1) terminals.splice(index, 1);
     for (const callback of [...listeners.close]) callback(terminal);
    } };
    terminals.push(terminal);
    return terminal;
   }
  }
 };
 const context = { require: name => name === 'vscode' ? vscode : require(name), module: { exports: {} }, Buffer, setTimeout, clearTimeout };
 vm.runInNewContext(fs.readFileSync(extensionPath, 'utf8') + '\nmodule.exports.testRun = runQuickCommand; module.exports.markBusy = terminal => busyTerminals.add(terminal);', context, { filename: extensionPath });
 const ready = () => {
  const terminal = terminals.at(-1);
  terminal.shellIntegration = { executeCommand: command => sent.push({ command }), cwd: first };
  for (const callback of [...listeners.shell]) callback({ terminal, shellIntegration: terminal.shellIntegration });
 };
 return { vscode, first, second, sent, terminals, listeners, ready, markBusy: context.module.exports.markBusy, run: () => context.module.exports.testRun('test') };
}

test('project switch during metadata read cannot dispatch into new project', async () => {
 const f = fixture();
 let finishRead;
 f.vscode.workspace.fs.readFile = () => new Promise(resolve => { finishRead = resolve; });
 const running = f.run();
 f.vscode.workspace.workspaceFolders = [{ uri: f.second }];
 finishRead(Buffer.from('{"scripts":{"test":"first-project-test"}}'));
 await new Promise(resolve => setImmediate(resolve));
 if (f.terminals.length) f.ready();
 await running;
 assert.equal(f.terminals.length, 0);
 assert.equal(f.sent.length, 0);
});

test('project switch during shell startup closes only the obsolete created shell', async () => {
 const f = fixture();
 const running = f.run();
 await new Promise(resolve => setImmediate(resolve));
 assert.equal(f.terminals.length, 1);
 f.vscode.workspace.workspaceFolders = [{ uri: f.second }];
 f.ready();
 await running;
 assert.equal(f.terminals.length, 0);
 assert.equal(f.sent.length, 0);
 assert.equal(f.listeners.shell.size + f.listeners.close.size, 0);
});

test('unchanged project dispatches once and removes startup listeners', async () => {
 const f = fixture();
 const running = f.run();
 await new Promise(resolve => setImmediate(resolve));
 f.ready();
 await running;
 assert.equal(f.sent.length, 1);
 assert.equal(f.sent[0].command, 'npm run test');
 assert.equal(f.listeners.shell.size + f.listeners.close.size, 0);
});

test('project switch preserves a shell with an observed user command', async () => {
 const f = fixture();
 const running = f.run();
 await new Promise(resolve => setImmediate(resolve));
 f.markBusy(f.terminals[0]);
 f.vscode.workspace.workspaceFolders = [{ uri: f.second }];
 f.ready();
 await running;
 assert.equal(f.terminals.length, 1);
 assert.equal(f.sent.length, 0);
});
