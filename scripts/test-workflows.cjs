'use strict';

// Launch a real, isolated extension host. Fixtures never touch the user's projects/profile.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const executable = process.argv[2] || path.join(root, 'code-oss/scripts/code.sh');
const extensionPath = process.argv[2]
	? path.resolve(path.dirname(executable), '../Resources/app/extensions/devflow-core')
	: path.join(root, 'code-oss/extensions/devflow-core');
// Canonicalize macOS /var -> /private/var so language servers and the workspace
// API agree on fixture identity.
const sandbox = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'devflow-workflows-')));
const workspace = path.join(sandbox, 'project with spaces');
fs.mkdirSync(path.join(workspace, '.vscode'), { recursive: true });
fs.mkdirSync(path.join(sandbox, 'shell'));
fs.writeFileSync(path.join(workspace, 'package.json'), JSON.stringify({
	name: 'devflow-workflow-fixture', version: '1.0.0', private: true,
	scripts: Object.fromEntries(['dev', 'lint', 'build', 'test', 'typecheck', 'format', 'postinstall'].map(name => [name, `node runner.cjs ${name}`]))
}));
fs.writeFileSync(path.join(workspace, 'runner.cjs'), `const fs = require('node:fs'); fs.appendFileSync('runs.jsonl', JSON.stringify({ script: process.argv[2], cwd: process.cwd() }) + '\\n'); if (process.argv[2] === 'dev') setTimeout(() => {}, 2500);`);
fs.writeFileSync(path.join(workspace, 'example.js'), 'function workflowExample() { return 42; }\n');
fs.writeFileSync(path.join(workspace, 'example.ipynb'), JSON.stringify({
	nbformat: 4, nbformat_minor: 5,
	metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } },
	cells: [
		{ id: 'code', cell_type: 'code', metadata: {}, source: ['print(42)'], execution_count: null, outputs: [] },
		{ id: 'markdown', cell_type: 'markdown', metadata: {}, source: ['Workflow test'] }
	]
}));
fs.writeFileSync(path.join(workspace, '.vscode/settings.json'), JSON.stringify({
	'terminal.integrated.profiles.osx': { 'Workflow test zsh': { path: '/bin/zsh', args: ['-l'], env: { ZDOTDIR: path.join(sandbox, 'shell'), npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false' } } },
	'terminal.integrated.defaultProfile.osx': 'Workflow test zsh',
	'terminal.integrated.shellIntegration.enabled': true,
	'workbench.startupEditor': 'none'
}));
fs.mkdirSync(path.join(sandbox, 'user/User'), { recursive: true });
fs.writeFileSync(path.join(sandbox, 'user/User/settings.json'), JSON.stringify({ 'extensions.autoUpdate': false, 'update.mode': 'none' }));
execFileSync('git', ['init', '--quiet', workspace]);
execFileSync('git', ['-C', workspace, 'add', '.']);
execFileSync('git', ['-C', workspace, '-c', 'user.name=Workflow Test', '-c', 'user.email=workflow-test@localhost', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'Initialize isolated fixture']);
const args = [
	'--user-data-dir=' + path.join(sandbox, 'user'), '--extensions-dir=' + path.join(sandbox, 'extensions'),
	'--extensionDevelopmentPath=' + extensionPath,
	'--extensionTestsPath=' + path.join(root, 'code-oss/extensions/devflow-core/test/workflows.cjs'),
	'--disable-extension=GitHub.copilot-chat', '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust', workspace
];
console.log('Isolated workflow test artifacts:', sandbox);
const child = spawn(executable, args, { cwd: path.join(root, 'code-oss'), stdio: 'inherit', env: { ...process.env, VSCODE_SKIP_PRELAUNCH: '1' } });
const deadline = setTimeout(() => { console.error('Workflow test process exceeded 180 seconds'); child.kill('SIGTERM'); }, 180000);
child.on('error', error => { console.error(error); clearTimeout(deadline); process.exitCode = 1; });
child.on('exit', code => {
	clearTimeout(deadline);
	const logRoot = path.join(sandbox, 'user/logs');
	const errors = fs.existsSync(logRoot) ? fs.readdirSync(logRoot, { recursive: true })
		.filter(file => file.endsWith('.log'))
		.flatMap(file => fs.readFileSync(path.join(logRoot, file), 'utf8').split('\n')
			.filter(line => /\[error\]|Missing IExtensionHostProxy|UNKNOWN service/.test(line))
			// Development language servers write their Node inspector banner to stderr.
			.filter(line => !/\[error\] (Debugger listening on ws:\/\/127\.0\.0\.1:|For help, see: https:\/\/nodejs\.org\/)/.test(line))
			.map(line => file + ': ' + line)) : ['No runtime logs produced'];
	// Reproduced in the previous installed build with the same notebook fixture.
	// Keep this visible, but do not confuse a vendored Python discovery diagnostic
	// with a new workbench/extension-host regression. No other error is allowlisted.
	const baselineDiagnostic = line => /\/exthost\/ms-python\.python\/Python\.log: .*\[error\] Unable to find workspace for given file$/.test(line);
	const known = errors.filter(baselineDiagnostic);
	const regressions = errors.filter(line => !baselineDiagnostic(line));
	if (known.length) { console.warn('KNOWN BASELINE Python notebook-discovery diagnostic:', known.join('\n')); }
	if (regressions.length) { console.error('Runtime errors:', regressions.join('\n')); }
	process.exitCode = code === 0 && regressions.length === 0 ? 0 : 1;
});
