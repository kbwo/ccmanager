import {SessionState, Terminal} from '../../types/index.js';
import {BaseStateDetector} from './base.js';

export class RovoStateDetector extends BaseStateDetector {
	detectState(terminal: Terminal, _currentState: SessionState): SessionState {
		const lines = this.getTerminalLines(terminal, 30);
		const panel = lines.findLastIndex(line =>
			line.trimStart().startsWith('╭─'),
		);

		// Questions and permission dialogs keep the spinner running. Only
		// inspect the current panel: old decisions can remain in the transcript.
		if (
			/^\s*╭─+ Permission Required ─/.test(lines[panel] ?? '') ||
			(lines.at(-1)?.trim() === '⏎: Select | Esc: Cancel' &&
				lines.at(-2)?.trimStart().startsWith('╰─'))
		) {
			return 'waiting_input';
		}

		if (panel < 1) return 'idle';

		// On narrow terminals the model stays beside the spinner and the
		// thinking label wraps onto one or two lines above the composer.
		const status = lines
			.slice(Math.max(0, panel - 5), panel)
			.join('\n')
			.trimEnd();
		return /(?:^|\n)\s*[⬡⬢] (?:.*\n\s*)?Rovo is\s+thinking\b.*$/.test(status)
			? 'busy'
			: 'idle';
	}

	detectBackgroundTask(_terminal: Terminal): number {
		return 0;
	}

	detectTeamMembers(_terminal: Terminal): number {
		return 0;
	}
}
