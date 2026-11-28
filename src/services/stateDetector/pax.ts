import {SessionState, Terminal} from '../../types/index.js';
import {BaseStateDetector} from './base.js';

// While a turn runs, the rule above the prompt becomes a title row:
// `─ Working ⠏ 9s · Esc to interrupt ───`. Pax sets no terminal title or
// OSC status, so this row is the only busy cue on screen.
// Source: `_working_title` in src/pydantic_ai_pax/ui/prompt/live_prompt.py
const WORKING_ROW_PATTERN = /^─ Working /m;

// Every inline question picker (the `ask_user_question` tool, permission
// approvals and the folder trust question) shows its keys on its last row.
// The row is cut from the right on a narrow terminal, so match its start.
// Source: `QuestionMenu.hint` in src/pydantic_ai_pax/ui/menus/question_menu.py
const QUESTION_HINTS = [
	'Up/Down or Tab/Shift+Tab move - ',
	// typing a custom answer
	'Enter submits - Esc back - Ctrl+C decline',
];

// Folder trust question asked on the first interactive launch in a folder.
// Source: src/pydantic_ai_pax/ui/menus/trust_prompt.py
const TRUST_QUESTION = 'Trust this folder?';

/**
 * State detector for Pax, also used for Code Puppy, a distribution of Pax.
 * Command: pydantic-ai-pax (Code Puppy: code-puppy, pup). Not the plain `pax`
 * name, which is also the POSIX archive utility on many systems.
 * Source: https://github.com/pydantic/pydantic-ai/tree/main/src/pydantic_ai_pax
 */
export class PaxStateDetector extends BaseStateDetector {
	detectState(terminal: Terminal, _currentState: SessionState): SessionState {
		const content = this.getTerminalContent(terminal, 30);

		if (
			QUESTION_HINTS.some(hint => content.includes(hint)) ||
			content.includes(TRUST_QUESTION)
		) {
			return 'waiting_input';
		}

		if (WORKING_ROW_PATTERN.test(content)) {
			return 'busy';
		}

		return 'idle';
	}

	detectBackgroundTask(_terminal: Terminal): number {
		return 0;
	}

	detectTeamMembers(_terminal: Terminal): number {
		return 0;
	}
}
