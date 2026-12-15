/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Devflow. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

'use strict';

const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const vscode = require('vscode');

function documentsUri() {
	return vscode.Uri.file(path.join(os.homedir(), 'Documents'));
}

function isProjectsHome() {
	const folders = vscode.workspace.workspaceFolders;
	return folders?.length === 1 && path.resolve(folders[0].uri.fsPath) === path.resolve(documentsUri().fsPath);
}

const busyTerminals = new Set();
const idleTerminals = new Set();
const reservedTerminals = new Set();

async function pathExists(uri) {
	try {
		await vscode.workspace.fs.stat(uri);
		return true;
	} catch {
		return false;
	}
}

async function getProjectContext() {
	const root = vscode.workspace.workspaceFolders?.[0]?.uri;
	if (!root) {
		return { root: undefined, name: 'Open a project', packageManager: 'npm', scripts: {} };
	}

	let scripts = {};
	try {
		const contents = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(root, 'package.json'));
		const packageJson = JSON.parse(Buffer.from(contents).toString('utf8'));
		scripts = packageJson.scripts ?? {};
	} catch {
		// Non-JavaScript workspaces can still use the setup commands.
	}

	let packageManager = 'npm';
	const lockfiles = [
		['pnpm-lock.yaml', 'pnpm'],
		['yarn.lock', 'yarn'],
		['bun.lock', 'bun'],
		['bun.lockb', 'bun']
	];
	const present = await Promise.all(lockfiles.map(([lockfile]) => pathExists(vscode.Uri.joinPath(root, lockfile))));
	const match = present.indexOf(true);
	if (match !== -1) {
		packageManager = lockfiles[match][1];
	}

	return { root, name: path.basename(root.fsPath), packageManager, scripts };
}

function packageScriptCommand(packageManager, script) {
	if (packageManager === 'yarn') {
		return `yarn ${script}`;
	}
	return `${packageManager} run ${script}`;
}

function installCommand(packageManager) {
	return packageManager === 'npm' ? 'npm install' : `${packageManager} install`;
}

function waitForShellIntegration(terminal, timeout = 1000) {
	if (terminal.shellIntegration) {
		return Promise.resolve(terminal.shellIntegration);
	}

	return new Promise(resolve => {
		let settled = false;
		const finish = shellIntegration => {
			if (settled) {
				return;
			}
			settled = true;
			clearTimeout(timeoutHandle);
			shellIntegrationListener.dispose();
			terminalCloseListener.dispose();
			resolve(shellIntegration);
		};
		const shellIntegrationListener = vscode.window.onDidChangeTerminalShellIntegration(event => {
			if (event.terminal === terminal) {
				finish(event.shellIntegration);
			}
		});
		const terminalCloseListener = vscode.window.onDidCloseTerminal(closedTerminal => {
			if (closedTerminal === terminal) {
				finish(undefined);
			}
		});
		const timeoutHandle = setTimeout(() => finish(terminal.shellIntegration), timeout);
	});
}

async function runInTerminal(root, command, label, longRunning, reuseExisting = !longRunning) {
	if (!root) {
		void vscode.window.showInformationMessage('Open a project before running a command.');
		return;
	}
	const isCurrentProject = () => vscode.workspace.workspaceFolders?.[0]?.uri.toString() === root.toString();
	// Project metadata was read asynchronously. Never dispatch an old project's
	// command into a newly selected workspace.
	if (!isCurrentProject()) {
		return;
	}

	let terminal;
	let createdTerminal = false;
	// Reuse only a known-idle shell in this project. An unknown cwd may have been
	// changed by the user, and sending a workflow there could modify another project.
	const available = candidate => !!candidate
		&& idleTerminals.has(candidate)
		&& !busyTerminals.has(candidate)
		&& !reservedTerminals.has(candidate)
		&& candidate.shellIntegration?.cwd?.scheme === root.scheme
		&& path.resolve(candidate.shellIntegration.cwd.fsPath) === path.resolve(root.fsPath);
	if (reuseExisting) {
		terminal = available(vscode.window.activeTerminal) ? vscode.window.activeTerminal : vscode.window.terminals.find(available);
	}

	if (!terminal) {
		terminal = vscode.window.createTerminal({ name: `Devflow · ${label}`, cwd: root });
		createdTerminal = true;
	}

	// Claim synchronously, before shell startup or IPC can yield to another click.
	// Without shell integration, retain the claim until close: idleness is unknown.
	reservedTerminals.add(terminal);
	try {
		terminal.show(false);
		const shellIntegration = createdTerminal ? await waitForShellIntegration(terminal) : terminal.shellIntegration;
		if (!vscode.window.terminals.includes(terminal)) {
			reservedTerminals.delete(terminal);
			return;
		}
		if (!isCurrentProject()) {
			reservedTerminals.delete(terminal);
			if (createdTerminal && shellIntegration && !busyTerminals.has(terminal)) {
				terminal.dispose();
			}
			return;
		}
		if (shellIntegration) {
			shellIntegration.executeCommand(command);
		} else {
			terminal.sendText(command, true);
		}
	} catch (error) {
		reservedTerminals.delete(terminal);
		throw error;
	}
}

async function runQuickCommand(id) {
	const project = await getProjectContext();
	const hasScript = name => Object.hasOwn(project.scripts, name);
	const script = name => packageScriptCommand(project.packageManager, name);
	const verificationSteps = ['lint', 'build'].filter(hasScript).map(script);
	const commands = new Map([
		['dev', { label: 'Dev Server', command: hasScript('dev') ? script('dev') : undefined, longRunning: true, reuseExisting: true }],
		['verify', { label: 'Check & Build', command: verificationSteps.join(' && ') || undefined }],
		['test', { label: 'Tests', command: hasScript('test') ? script('test') : undefined }],
		['install', { label: 'Install', command: installCommand(project.packageManager) }],
		['types', { label: 'Type Check', command: hasScript('typecheck') ? script('typecheck') : 'npx tsc --noEmit' }],
		['format', { label: 'Format', command: hasScript('format') ? script('format') : 'npx prettier . --write' }],
		['status', { label: 'Git Status', command: 'git status --short --branch' }],
		['next', { label: 'New Next.js App', command: 'npx create-next-app@latest', longRunning: true }],
		['shadcn-init', { label: 'Initialize shadcn', command: 'npx shadcn@latest init --preset b1VlIttI --template next' }],
		['shadcn-all', { label: 'Add Components', command: 'npx shadcn@latest add --all' }]
	]);
	const item = commands.get(id);
	if (!item?.command) {
		void vscode.window.showInformationMessage(`${item?.label ?? 'Command'} is not configured in this project.`);
		return;
	}
	await runInTerminal(project.root, item.command, item.label, item.longRunning, item.reuseExisting);
}

async function ensureModernShell() {
	const windowConfiguration = vscode.workspace.getConfiguration('window');
	if (windowConfiguration.get('titleBarStyle') !== 'custom') {
		await windowConfiguration.update('titleBarStyle', 'custom', vscode.ConfigurationTarget.Global);
	}
	if (windowConfiguration.get('customTitleBarVisibility') === 'windowed') {
		await windowConfiguration.update('customTitleBarVisibility', 'auto', vscode.ConfigurationTarget.Global);
	}

	const activityBarConfiguration = vscode.workspace.getConfiguration('workbench.activityBar');
	if (activityBarConfiguration.get('location') !== 'hidden') {
		await activityBarConfiguration.update('location', 'hidden', vscode.ConfigurationTarget.Global);
	}

	const workbenchConfiguration = vscode.workspace.getConfiguration('workbench');
	if (workbenchConfiguration.get('experimental.modernUI') !== true) {
		await workbenchConfiguration.update('experimental.modernUI', true, vscode.ConfigurationTarget.Global);
	}

	const breadcrumbsConfiguration = vscode.workspace.getConfiguration('breadcrumbs');
	if (breadcrumbsConfiguration.get('enabled') !== false) {
		await breadcrumbsConfiguration.update('enabled', false, vscode.ConfigurationTarget.Global);
	}

	const diffEditorConfiguration = vscode.workspace.getConfiguration('diffEditor');
	if (diffEditorConfiguration.get('renderSideBySide') !== false) {
		await diffEditorConfiguration.update('renderSideBySide', false, vscode.ConfigurationTarget.Global);
	}
	if (diffEditorConfiguration.get('experimental.useTrueInlineView') !== false) {
		await diffEditorConfiguration.update('experimental.useTrueInlineView', false, vscode.ConfigurationTarget.Global);
	}
	if (diffEditorConfiguration.get('renderIndicators') !== false) {
		await diffEditorConfiguration.update('renderIndicators', false, vscode.ConfigurationTarget.Global);
	}
	if (diffEditorConfiguration.get('wordWrap') !== 'on') {
		await diffEditorConfiguration.update('wordWrap', 'on', vscode.ConfigurationTarget.Global);
	}
}

async function openFolder(uri) {
	await vscode.commands.executeCommand('vscode.openFolder', uri, { forceReuseWindow: true });
}

async function newProject() {
	const name = await vscode.window.showInputBox({
		title: 'New project',
		prompt: 'Create a project in Documents',
		placeHolder: 'Project name',
		validateInput: value => {
			const trimmed = value.trim();
			if (!trimmed) {
				return 'Enter a project name.';
			}
			if (trimmed === '.' || trimmed === '..' || /[/:\\\0]/.test(trimmed)) {
				return 'Use a simple folder name without slashes or colons.';
			}
			return undefined;
		}
	});

	if (!name) {
		return;
	}

	const projectUri = vscode.Uri.joinPath(documentsUri(), name.trim());
	try {
		await fs.mkdir(projectUri.fsPath);
	} catch (error) {
		if (error && error.code === 'EEXIST') {
			const choice = await vscode.window.showWarningMessage(
				`A project named "${name.trim()}" already exists.`,
				'Open project'
			);
			if (choice === 'Open project') {
				await openFolder(projectUri);
			}
			return;
		}

		throw error;
	}

	await openFolder(projectUri);
}

async function openProject() {
	const selected = await vscode.window.showOpenDialog({
		title: 'Open project from Documents',
		defaultUri: documentsUri(),
		canSelectFiles: false,
		canSelectFolders: true,
		canSelectMany: false,
		openLabel: 'Open project'
	});

	if (selected?.[0]) {
		await openFolder(selected[0]);
	}
}

class ProjectsProvider {
	constructor() {
		this.emitter = new vscode.EventEmitter();
		this.onDidChangeTreeData = this.emitter.event;
	}

	refresh() {
		this.emitter.fire(undefined);
	}

	getTreeItem(node) {
		const item = new vscode.TreeItem(
			path.basename(node.uri.fsPath),
			vscode.TreeItemCollapsibleState.Collapsed
		);
		item.resourceUri = node.uri;
		item.contextValue = 'devflowProject';
		item.command = {
			command: 'devflow.openProjectItem',
			title: 'Open folder',
			arguments: [node.uri]
		};
		item.tooltip = `Click the folder name to open it. Use the arrow to browse inside.\n${node.uri.fsPath}`;
		return item;
	}

	async getChildren(node) {
		const parent = node?.uri ?? documentsUri();
		const entries = await fs.readdir(parent.fsPath, { withFileTypes: true });
		return entries
			.filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
			.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
			.map(entry => ({
				uri: vscode.Uri.joinPath(parent, entry.name),
				depth: (node?.depth ?? -1) + 1
			}));
	}

	dispose() {
		this.emitter.dispose();
	}
}

async function showProjects(provider, focusSearch = true) {
	provider.refresh();
	await vscode.commands.executeCommand('devflow.projectsView.focus');
	if (focusSearch) {
		await vscode.commands.executeCommand('list.find');
	}
}

async function showFiles() {
	await vscode.commands.executeCommand('workbench.view.explorer');
	await vscode.commands.executeCommand('list.find');
}

async function showGit() {
	await vscode.commands.executeCommand('workbench.view.scm');
	await vscode.commands.executeCommand('list.closeFind');
}

async function updateProjectsContext(provider, reveal = false) {
	const projectsHome = isProjectsHome();
	await vscode.commands.executeCommand('setContext', 'devflow.projectsHome', projectsHome);

	if (projectsHome && reveal) {
		await showProjects(provider);
	} else {
		provider.refresh();
		if (reveal) {
			await showFiles();
		}
	}
}

async function activate(context) {
	const projectsProvider = new ProjectsProvider();
	const projectsView = vscode.window.createTreeView('devflow.projectsView', {
		treeDataProvider: projectsProvider
	});
	context.subscriptions.push(
		projectsProvider,
		projectsView,
		vscode.window.onDidStartTerminalShellExecution(event => {
			idleTerminals.delete(event.terminal);
			busyTerminals.add(event.terminal);
		}),
		vscode.window.onDidEndTerminalShellExecution(event => {
			busyTerminals.delete(event.terminal);
			reservedTerminals.delete(event.terminal);
			idleTerminals.add(event.terminal);
		}),
		vscode.window.onDidCloseTerminal(terminal => {
			busyTerminals.delete(terminal);
			reservedTerminals.delete(terminal);
			idleTerminals.delete(terminal);
		}),
		projectsView.onDidChangeVisibility(async event => {
			if (event.visible) {
				await vscode.commands.executeCommand('devflow.projectsView.focus');
				await vscode.commands.executeCommand('list.find');
			}
		}),
		vscode.commands.registerCommand('devflow.newProject', newProject),
		vscode.commands.registerCommand('devflow.openProject', openProject),
		vscode.commands.registerCommand('devflow.openProjectItem', openFolder),
		vscode.commands.registerCommand('devflow.showProjects', () => showProjects(projectsProvider)),
		vscode.commands.registerCommand('devflow.showFiles', showFiles),
		vscode.commands.registerCommand('devflow.showGit', showGit),
		vscode.commands.registerCommand('devflow.runQuickCommand', runQuickCommand),
		vscode.commands.registerCommand('devflow.refreshProjects', () => projectsProvider.refresh()),
		vscode.workspace.onDidChangeWorkspaceFolders(() => updateProjectsContext(projectsProvider, true)),
		vscode.workspace.onDidChangeConfiguration(event => {
			if (
				event.affectsConfiguration('window.customTitleBarVisibility') ||
				event.affectsConfiguration('window.titleBarStyle') ||
				event.affectsConfiguration('workbench.activityBar.location') ||
				event.affectsConfiguration('workbench.experimental.modernUI') ||
				event.affectsConfiguration('breadcrumbs.enabled')
			) {
				void ensureModernShell();
			}
		})
	);

	await ensureModernShell();
	await updateProjectsContext(projectsProvider, true);

	if (!vscode.workspace.workspaceFolders?.length && vscode.window.visibleTextEditors.length === 0) {
		try {
			await fs.access(documentsUri().fsPath);
			await openFolder(documentsUri());
		} catch {
			// Keep the empty workspace if Documents is unavailable.
		}
	}
}

function deactivate() { }

module.exports = { activate, deactivate };
