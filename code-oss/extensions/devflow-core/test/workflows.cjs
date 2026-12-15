'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(predicate, label) {
	const deadline = Date.now() + 25000;
	while (Date.now() < deadline) {
		if (await predicate()) { return; }
		await delay(50);
	}
	throw new Error('Timed out: ' + label);
}

exports.run = async () => {
	const root = vscode.workspace.workspaceFolders[0].uri.fsPath;
	const realRoot = await fs.realpath(root);
	const starts = [];
	const ends = [];
	const subscriptions = [
		vscode.window.onDidStartTerminalShellExecution(event => starts.push(event)),
		vscode.window.onDidEndTerminalShellExecution(event => ends.push(event))
	];
	const records = async () => (await fs.readFile(path.join(root, 'runs.jsonl'), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
	async function run(id) {
		const start = starts.length;
		await vscode.commands.executeCommand('devflow.runQuickCommand', id);
		await until(() => starts.length > start, id + ' start');
		const execution = starts[start].execution;
		await until(() => ends.some(event => event.execution === execution), id + ' completion');
		assert.equal(ends.find(event => event.execution === execution).exitCode, 0, id + ' exit code');
		return starts[start].terminal;
	}
	try {
		const extension = vscode.extensions.all.find(item => item.packageJSON.name === 'devflow-core');
		assert.ok(extension, 'Devflow extension is installed');
		await extension.activate();
		const document = await vscode.workspace.openTextDocument(path.join(root, 'example.js'));
		await vscode.window.showTextDocument(document);
		await vscode.commands.executeCommand('workbench.action.showCommands');
		await vscode.commands.executeCommand('workbench.action.closeQuickOpen');
		await vscode.commands.executeCommand('workbench.action.openSettings', 'terminal cursor');
		await delay(1000);
		await vscode.window.showTextDocument(document);
		const inlineProvider = vscode.languages.registerInlineCompletionItemProvider('javascript', {
			provideInlineCompletionItems: () => []
		});
		subscriptions.push(inlineProvider);
		const webview = vscode.window.createWebviewPanel('devflow-test', 'Workflow API Test', vscode.ViewColumn.Beside, {});
		webview.webview.html = '<!doctype html><html><body>Ordinary webviews work.</body></html>';
		webview.dispose();
		const notebook = await vscode.workspace.openNotebookDocument(vscode.Uri.file(path.join(root, 'example.ipynb')));
		assert.deepEqual(notebook.getCells().map(cell => cell.kind), [vscode.NotebookCellKind.Code, vscode.NotebookCellKind.Markup]);
		await vscode.window.showNotebookDocument(notebook);
		await delay(1000);
		await vscode.window.showTextDocument(document);
		// Exercise the actual bundled JS/TS language service, not just an editor DOM.
		await until(async () => (await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', document.uri))?.some(symbol => symbol.name === 'workflowExample'), 'JavaScript symbols');
		const languageUri = vscode.Uri.file(path.join(root, 'navigation.ts'));
		await fs.writeFile(languageUri.fsPath, 'const auditValue: number = 42;\nconsole.log(auditValue);\n');
		const languageDocument = await vscode.workspace.openTextDocument(languageUri);
		await vscode.window.showTextDocument(languageDocument);
		await until(async () => (await vscode.commands.executeCommand('vscode.executeDefinitionProvider', languageUri, new vscode.Position(1, 15)))?.length > 0, 'TypeScript definition');
		const edit = new vscode.WorkspaceEdit();
		edit.insert(languageUri, new vscode.Position(2, 0), '// Saved Unicode 日本語\n');
		assert.equal(await vscode.workspace.applyEdit(edit), true);
		assert.equal(await languageDocument.save(), true);
		assert.ok((await fs.readFile(languageUri.fsPath, 'utf8')).includes('Saved Unicode 日本語'));
		const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, 'audit-events/**'));
		subscriptions.push(watcher);
		const created = new Set();
		const deleted = new Set();
		subscriptions.push(watcher.onDidCreate(uri => created.add(uri.fsPath)), watcher.onDidDelete(uri => deleted.add(uri.fsPath)));
		await fs.mkdir(path.join(root, 'audit-events'));
		await Promise.all(Array.from({ length: 100 }, (_, i) => fs.writeFile(path.join(root, 'audit-events', `file ${i}.txt`), 'external edit')));
		await until(() => created.has(path.join(root, 'audit-events/file 99.txt')), 'external file creation storm');
		await fs.rename(path.join(root, 'audit-events/file 99.txt'), path.join(root, 'audit-events/renamed 日本語.txt'));
		await until(() => deleted.has(path.join(root, 'audit-events/file 99.txt')) && created.has(path.join(root, 'audit-events/renamed 日本語.txt')), 'external rename');
		await fs.rm(path.join(root, 'audit-events'), { recursive: true });
		console.log('PASS: bundled JavaScript symbols, TypeScript definition, Unicode save, external file event storm and rename');
		const terminal = await run('test');
		await until(() => terminal.shellIntegration?.cwd?.fsPath === root, 'shell cwd');
		assert.equal(await run('types'), terminal, 'idle shell is reused');
		for (const id of ['verify', 'format', 'install', 'status']) { await run(id); }
		assert.deepEqual((await records()).map(record => record.script), ['test', 'typecheck', 'lint', 'build', 'format', 'postinstall']);
		assert.ok((await records()).every(record => record.cwd === realRoot), 'all scripts execute in the selected project');

		const concurrentStart = starts.length;
		await Promise.all(['dev', 'test'].map(id => vscode.commands.executeCommand('devflow.runQuickCommand', id)));
		await until(() => starts.length >= concurrentStart + 2, 'concurrent runs');
		const concurrent = starts.slice(concurrentStart, concurrentStart + 2);
		assert.notEqual(concurrent[0].terminal, concurrent[1].terminal, 'concurrent commands cannot claim one terminal');
		await until(() => concurrent.every(start => ends.some(end => end.execution === start.execution)), 'concurrent completion');

		for (const current of [...vscode.window.terminals]) { if (current !== terminal) { current.dispose(); } }
		terminal.shellIntegration.executeCommand('cd ..');
		await until(() => terminal.shellIntegration.cwd?.fsPath === path.dirname(root), 'user changes cwd');
		const projectTerminal = await run('test');
		assert.notEqual(projectTerminal, terminal, 'shell in another directory is never reused');
		assert.equal((await records()).at(-1).cwd, realRoot);

		for (const current of [...vscode.window.terminals]) { current.dispose(); }
		await until(() => vscode.window.terminals.length === 0, 'terminals close');
		await vscode.workspace.getConfiguration('terminal.integrated.shellIntegration').update('enabled', false, vscode.ConfigurationTarget.Workspace);
		const count = (await records()).length;
		await vscode.commands.executeCommand('devflow.runQuickCommand', 'test');
		await until(async () => (await records()).length === count + 1, 'sendText fallback');
		const fallback = vscode.window.terminals[0];
		assert.equal(fallback.shellIntegration, undefined);
		await vscode.commands.executeCommand('devflow.runQuickCommand', 'test');
		await until(async () => (await records()).length === count + 2, 'second fallback');
		assert.equal(vscode.window.terminals.length, 2, 'unknown-idle terminal is not reused');
		console.log('PASS: workflow commands, script order, cwd safety, idle reuse, concurrency, shell-integration fallback, editor, command palette, settings, webviews, inline provider registration and notebook cells');
	} finally {
		for (const subscription of subscriptions) { subscription.dispose(); }
		for (const terminal of vscode.window.terminals) { terminal.dispose(); }
	}
};
