import {beforeEach, describe, expect, it} from 'vitest';
import {createStateDetector} from './index.js';
import {PaxStateDetector} from './pax.js';
import {createMockTerminal} from './testUtils.js';

// Frames captured from pydantic-ai-pax 0.77.0 (and the trust question from
// code-puppy 1.0.1) in a 160x45 tmux pane, trimmed to the rows that matter.
const RULE = '─'.repeat(160);
const titleRow = (title: string) => title.padEnd(160, '─');

const IDLE_FRAME = [
	'> Run the shell command `sleep 25` and then reply with just the word done.',
	'Thinking Planning shell command execution',
	'● run_code code="result = await shell(command=\\"sleep 2…',
	'● shell sleep 25',
	'  ⎿ exit 0',
	'done',
	'Done in 32s',
	RULE,
	'❯',
	RULE,
	'openai-codex:gpt-5.6-luna | /tmp/paxcap | trusted | full access | context: 5k/1.1m tokens | 61 output tokens | $0.0013 | ready',
];

const BUSY_FRAME = [
	'> Run the shell command `sleep 25` and then reply with just the word done.',
	'Thinking Planning shell command execution',
	'● run_code code="result = await shell(command=\\"sleep 2…',
	'● shell sleep 25',
	titleRow('─ Working ⠏ 9s · Esc to interrupt '),
	'❯',
	RULE,
	'openai-codex:gpt-5.6-luna | /tmp/paxcap | trusted | full access | context: 5k/1.1m tokens | ~28 streamed tokens | $0.0011 | running: run_code',
];

// Before the first response the toolbar reads `waiting` (on the model).
const BUSY_FRAME_BEFORE_RESPONSE = [
	'> Run the shell command `sleep 25` and then reply with just the word done.',
	titleRow('─ Working ⠇ 2s · Esc to interrupt '),
	'❯',
	RULE,
	'openai-codex:gpt-5.6-luna | /tmp/paxcap | trusted | full access | context: 0/1.1m tokens | ~0 streamed tokens | waiting',
];

const ASK_USER_FRAME = [
	'> Call the ask_user_question tool now to ask me one multiple-choice question: which color do I prefer, options red, green, blue.',
	'● ask_user_question Color',
	'Color',
	'Which color do you prefer?',
	'> 1. Red',
	'  2. Green',
	'  3. Blue',
	'  4. Other (type answer)',
	'Up/Down or Tab/Shift+Tab move - number/Enter select - Esc decline',
];

const ASK_USER_OTHER_FRAME = [
	'Color',
	'Which color do you prefer?',
	'  1. Red',
	'  2. Green',
	'  3. Blue',
	'> 4. Other (type answer)',
	'Up/Down or Tab/Shift+Tab move - type your answer - Esc decline',
];

const TRUST_FRAME = [
	'pydantic-ai-pax 0.77.0',
	'/new starts a session; /resume restores one; /exit quits. Esc or Ctrl+C interrupts a turn.',
	'',
	'/tmp/paxcap: this repository and its worktrees.',
	"Untrusted, the agent can still read, edit and run code here, and instruction files and skills reach the model as the repository's, not yours.",
	'',
	'Trust this folder?',
	'/tmp/paxcap: this repository and its worktrees.',
	"Untrusted, the agent can still read, edit and run code here, and instruction files and skills reach the model as the repository's, not yours.",
	'  1. Yes, I trust this folder',
	'> 2. No, keep it untrusted',
	'Up/Down or Tab/Shift+Tab move - number/Enter select - Esc decline',
];

// After the trust answer, its explanation stays in the scrollback.
const TRUSTED_FRAME = [
	'pydantic-ai-pax 0.77.0',
	'/new starts a session; /resume restores one; /exit quits. Esc or Ctrl+C interrupts a turn.',
	'',
	'/tmp/paxcap: this repository and its worktrees.',
	"Untrusted, the agent can still read, edit and run code here, and instruction files and skills reach the model as the repository's, not yours.",
	'Trusted. /trust changes it.',
	'',
	RULE,
	'❯',
	RULE,
	'openai-codex:gpt-5.6-luna | /tmp/paxcap | trusted | full access | context: 0/1.1m tokens | ~0 streamed tokens | ready',
];

describe('PaxStateDetector', () => {
	let detector: PaxStateDetector;

	beforeEach(() => {
		detector = new PaxStateDetector();
	});

	it.each(['pax', 'code-puppy'] as const)(
		'is selected by the %s strategy',
		strategy => {
			expect(createStateDetector(strategy)).toBeInstanceOf(PaxStateDetector);
		},
	);

	it.each([
		['a finished turn', IDLE_FRAME],
		['an answered trust question', TRUSTED_FRAME],
	])('detects %s as idle', (_name, frame) => {
		expect(detector.detectState(createMockTerminal(frame), 'busy')).toBe(
			'idle',
		);
	});

	it.each([
		['while a tool runs', BUSY_FRAME],
		['before the first response', BUSY_FRAME_BEFORE_RESPONSE],
	])('detects the Working row %s as busy', (_name, frame) => {
		expect(detector.detectState(createMockTerminal(frame), 'idle')).toBe(
			'busy',
		);
	});

	it.each([
		['the ask_user_question picker', ASK_USER_FRAME],
		['the picker on its Other row', ASK_USER_OTHER_FRAME],
		['the folder trust question', TRUST_FRAME],
	])('detects %s as waiting_input', (_name, frame) => {
		expect(detector.detectState(createMockTerminal(frame), 'busy')).toBe(
			'waiting_input',
		);
	});

	it('detects a picker cut by a narrow terminal as waiting_input', () => {
		const terminal = createMockTerminal([
			'Which color do you prefer?',
			'> 1. Red',
			'Up/Down or Tab/Shift+Tab move - number/Ent…',
		]);

		expect(detector.detectState(terminal, 'busy')).toBe('waiting_input');
	});

	it('reports no background tasks or team members', () => {
		const terminal = createMockTerminal(BUSY_FRAME);

		expect(detector.detectBackgroundTask(terminal)).toBe(0);
		expect(detector.detectTeamMembers(terminal)).toBe(0);
	});
});
