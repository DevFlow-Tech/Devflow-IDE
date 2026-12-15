/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { localize } from '../../../nls.js';
import { MainContext } from '../common/extHost.protocol.js';
import { extHostCustomer, IExtHostContext } from '../../services/extensions/common/extHostCustomers.js';

/** Disabled APIs retain explicit protocol endpoints without loading their feature services. */
function unavailable(): never {
	throw new Error(localize('devflow.unsupportedApi', "This API is unavailable in Devflow's local development profile."));
}

/**
 * Provider registration is inert so language extensions with optional AI features still activate.
 * No provider state is retained, discovery stays empty, and execution fails explicitly.
 */
@extHostCustomer
export class MainThreadDisabledFeatures {
	constructor(context: IExtHostContext) {
		context.set(MainContext.MainThreadAgentEditorComments, {
			dispose: () => {},
			$createAgentEditorComments: unavailable,
			$addComment: unavailable,
			$deleteComment: unavailable,
			$disposeAgentEditorComments: async () => {},
		});
		context.set(MainContext.MainThreadLanguageModels, {
			dispose: () => {},
			$registerLanguageModelProvider: () => {},
			$onLMProviderChange: unavailable,
			$unregisterProvider: () => {},
			$tryStartChatRequest: unavailable,
			$reportResponsePart: unavailable,
			$reportResponseDone: unavailable,
			$selectChatModels: async () => [],
			$countTokens: unavailable,
			$cancelLanguageModelChatRequest: () => {},
			$fileIsIgnored: async () => false,
			$registerFileIgnoreProvider: () => {},
			$unregisterFileIgnoreProvider: () => {},
		});
		context.set(MainContext.MainThreadChatAgents2, {
			$handleProgressChunk: unavailable,
			$handleAnchorResolve: unavailable,
			dispose: () => {},
			$registerAgent: () => {},
			$registerChatParticipantDetectionProvider: () => {},
			$unregisterChatParticipantDetectionProvider: () => {},
			$registerPromptFileProvider: () => {},
			$unregisterPromptFileProvider: () => {},
			$onDidChangePromptFiles: unavailable,
			$registerChatSessionCustomizationProvider: () => {},
			$unregisterChatSessionCustomizationProvider: () => {},
			$onDidChangeCustomizations: unavailable,
			$registerAgentCompletionsProvider: () => {},
			$unregisterAgentCompletionsProvider: () => {},
			$updateAgent: unavailable,
			$unregisterAgent: () => {},
			$transferActiveChatSession: unavailable,
			$provideCustomAgents: async () => [],
			$provideInstructions: async () => [],
			$provideSkills: async () => [],
			$provideSlashCommands: async () => [],
			$provideHooks: async () => [],
			$providePlugins: async () => [],
		});
		context.set(MainContext.MainThreadCodeMapper, {
			dispose: () => {},
			$registerCodeMapperProvider: () => {},
			$unregisterCodeMapperProvider: () => {},
			$handleProgress: unavailable,
		});
		context.set(MainContext.MainThreadLanguageModelTools, {
			dispose: () => {},
			$getTools: async () => [],
			$acceptToolProgress: unavailable,
			$invokeTool: unavailable,
			$countTokensForInvocation: unavailable,
			$registerTool: () => {},
			$registerToolWithDefinition: () => {},
			$unregisterTool: () => {},
		});
		context.set(MainContext.MainThreadEmbeddings, {
			dispose: () => {},
			$registerEmbeddingProvider: () => {},
			$unregisterEmbeddingProvider: () => {},
			$computeEmbeddings: unavailable,
		});
		context.set(MainContext.MainThreadSpeech, {
			dispose: () => {},
			$registerProvider: () => {},
			$unregisterProvider: () => {},
			$emitSpeechToTextEvent: unavailable,
			$emitTextToSpeechEvent: unavailable,
			$emitKeywordRecognitionEvent: unavailable,
		});
		context.set(MainContext.MainThreadAiRelatedInformation, {
			$getAiRelatedInformation: unavailable,
			$registerAiRelatedInformationProvider: () => {},
			$unregisterAiRelatedInformationProvider: () => {},
		});
		context.set(MainContext.MainThreadAiEmbeddingVector, {
			$registerAiEmbeddingVectorProvider: () => {},
			$unregisterAiEmbeddingVectorProvider: () => {},
		});
		context.set(MainContext.MainThreadAiSettingsSearch, {
			$registerAiSettingsSearchProvider: () => {},
			$unregisterAiSettingsSearchProvider: () => {},
			$handleSearchResult: unavailable,
		});
		context.set(MainContext.MainThreadMcp, {
			$onDidChangeState: unavailable,
			$onDidPublishLog: unavailable,
			$onDidReceiveMessage: unavailable,
			$upsertMcpCollection: unavailable,
			$deleteMcpCollection: unavailable,
			$getTokenFromServerMetadata: unavailable,
			$getTokenForProviderId: unavailable,
			$logMcpAuthSetup: unavailable,
			$startMcpGateway: unavailable,
			$disposeMcpGateway: () => {},
		});
		context.set(MainContext.MainThreadChatContext, {
			dispose: () => {},
			$registerChatWorkspaceContextProvider: () => {},
			$registerChatExplicitContextProvider: () => {},
			$registerChatResourceContextProvider: () => {},
			$unregisterChatContextProvider: () => {},
			$updateWorkspaceContextItems: unavailable,
			$executeChatContextItemCommand: unavailable,
		});
		context.set(MainContext.MainThreadChatDebug, {
			dispose: () => {},
			$registerChatDebugLogProvider: () => {},
			$unregisterChatDebugLogProvider: () => {},
			$acceptChatDebugEvent: unavailable,
			$subscribeToCoreDebugEvents: unavailable,
			$unsubscribeFromCoreDebugEvents: () => {},
		});
		context.set(MainContext.MainThreadChatStatus, {
			$setEntry: unavailable,
			$disposeEntry: () => {},
		});
		context.set(MainContext.MainThreadChatQuota, {
			dispose: () => {},
			$updateQuotas: unavailable,
		});
		context.set(MainContext.MainThreadChatInputNotification, {
			$setNotification: unavailable,
			$disposeNotification: () => {},
		});
		context.set(MainContext.MainThreadChatOutputRenderer, {
			dispose: () => {},
			$registerChatOutputRenderer: () => {},
			$unregisterChatOutputRenderer: () => {},
		});
		context.set(MainContext.MainThreadChatSessions, {
			dispose: () => {},
			$registerChatSessionItemController: () => {},
			$updateChatSessionItemControllerCapabilities: unavailable,
			$unregisterChatSessionItemController: () => {},
			$updateChatSessionItems: unavailable,
			$addOrUpdateChatSessionItem: unavailable,
			$onDidCommitChatSessionItem: unavailable,
			$registerChatSessionContentProvider: () => {},
			$unregisterChatSessionContentProvider: () => {},
			$onDidChangeChatSessionOptions: unavailable,
			$onDidChangeChatSessionProviderOptions: unavailable,
			$updateChatSessionInputState: unavailable,
			$handleProgressChunk: unavailable,
			$handleAnchorResolve: unavailable,
			$handleProgressComplete: unavailable,
		});
	}

	dispose(): void {}
}
