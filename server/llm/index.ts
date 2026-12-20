import type { ServerConfig } from '../config.js';
import { createAgentBridgeProvider } from './agentBridge.js';
import { createAnthropicProvider } from './anthropic.js';
import { createFakeProvider } from './fake.js';
import type { LlmProvider } from './types.js';

export function createProvider(config: ServerConfig): LlmProvider {
  switch (config.provider) {
    case 'anthropic':
      return createAnthropicProvider({ model: config.model });
    case 'agent-bridge':
      return createAgentBridgeProvider();
    case 'fake':
      return createFakeProvider();
  }
}

export { LlmError, type LlmProvider } from './types.js';
