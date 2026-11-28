import {StateDetectionStrategy} from '../../types/index.js';
import {StateDetector} from './types.js';
import {ClaudeStateDetector} from './claude.js';
import {GeminiStateDetector} from './gemini.js';
import {CodexStateDetector} from './codex.js';
import {CursorStateDetector} from './cursor.js';
import {GitHubCopilotStateDetector} from './github-copilot.js';
import {ClineStateDetector} from './cline.js';
import {OpenCodeStateDetector} from './opencode.js';
import {KimiStateDetector} from './kimi.js';
import {MCodeStateDetector} from './mcode.js';
import {GrokStateDetector} from './grok.js';
import {PaxStateDetector} from './pax.js';

export function createStateDetector(
	strategy: StateDetectionStrategy = 'claude',
): StateDetector {
	switch (strategy) {
		case 'claude':
			return new ClaudeStateDetector();
		case 'gemini':
			return new GeminiStateDetector();
		case 'codex':
			return new CodexStateDetector();
		case 'cursor':
			return new CursorStateDetector();
		case 'github-copilot':
			return new GitHubCopilotStateDetector();
		case 'cline':
			return new ClineStateDetector();
		case 'opencode':
			return new OpenCodeStateDetector();
		case 'kimi':
			return new KimiStateDetector();
		case 'mcode':
			return new MCodeStateDetector();
		case 'grok':
			return new GrokStateDetector();
		// Code Puppy is a distribution of Pax and runs the same terminal UI.
		case 'pax':
		case 'code-puppy':
			return new PaxStateDetector();
		default:
			return new ClaudeStateDetector();
	}
}
