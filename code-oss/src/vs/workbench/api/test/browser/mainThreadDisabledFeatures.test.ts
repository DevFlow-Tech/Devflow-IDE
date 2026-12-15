/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'assert';
import { CancellationToken } from '../../../../base/common/cancellation.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../base/test/common/utils.js';
import { MainThreadDisabledFeatures } from '../../browser/mainThreadDisabledFeatures.js';
import { MainContext } from '../../common/extHost.protocol.js';
import { TestRPCProtocol } from '../common/testRPCProtocol.js';

suite('MainThreadDisabledFeatures', () => {
	const store = ensureNoDisposablesAreLeakedInTestSuite();
	let rpc: TestRPCProtocol;

	setup(() => {
		rpc = store.add(new TestRPCProtocol());
		store.add(new MainThreadDisabledFeatures(rpc));
	});

	test('startup discovery resolves empty over RPC', async () => {
		assert.deepStrictEqual(await rpc.getProxy(MainContext.MainThreadLanguageModels).$selectChatModels({}), []);
		assert.deepStrictEqual(await rpc.getProxy(MainContext.MainThreadLanguageModelTools).$getTools(), []);
	});

	test('optional tool registration does not break ordinary extension activation or retain tools', async () => {
		const tools = rpc.getProxy(MainContext.MainThreadLanguageModelTools);
		await tools.$registerTool('python.optional-tool', false);
		assert.deepStrictEqual(await tools.$getTools(), []);
		await tools.$unregisterTool('python.optional-tool');
		await tools.$unregisterTool('python.optional-tool');
	});

	test('unsupported execution fails explicitly over RPC', async () => {
		await assert.rejects(
			rpc.getProxy(MainContext.MainThreadEmbeddings).$computeEmbeddings('missing', ['hello'], CancellationToken.None),
			/unavailable in Devflow/,
		);
	});
});
