import {describe, expect, it} from 'vitest';
import {createStateDetector} from './index.js';
import {createMockTerminal} from './testUtils.js';

const question = [
	'╭─ Colour ─────╮',
	'│ Red          │',
	'│ Blue         │',
	'╰──────────────╯',
	'⏎: Select | Esc: Cancel',
];
const composer = [
	'╭──────────────╮',
	'│              │',
	'╰──────────────╯',
	'? for shortcuts.',
];

describe('RovoStateDetector', () => {
	const detector = createStateDetector('rovo');

	it.each(['⬡ Rovo is thinking...', '⬢ Rovo is thinking'])(
		'detects the active status row "%s" as busy',
		row => {
			const terminal = createMockTerminal([`  ${row}      Model`, ...composer]);
			expect(detector.detectState(terminal, 'idle')).toBe('busy');
		},
	);

	it.each([
		{status: ['⬡ Model', 'Rovo is thinking...']},
		{status: ['⬢ Model', '', 'Rovo is', 'thinking', '']},
	])(
		'detects a wrapped thinking status on narrow screens: $status',
		({status}) => {
			const terminal = createMockTerminal([...status, ...composer]);
			expect(detector.detectState(terminal, 'idle')).toBe('busy');
		},
	);

	it('detects a permission panel even when its controls are clipped', () => {
		const terminal = createMockTerminal([
			'⬡ Rovo is thinking...',
			'╭─ Permission Required ──────╮',
			'│ Would you like to allow    │',
			'│ this tool?                 │',
		]);
		expect(detector.detectState(terminal, 'busy')).toBe('waiting_input');
	});

	it('prioritizes the active question over the thinking spinner', () => {
		const terminal = createMockTerminal([
			'⬢ Rovo is thinking..',
			...question,
			'',
		]);
		expect(detector.detectState(terminal, 'busy')).toBe('waiting_input');
	});

	it('returns to busy when a previous question remains in the transcript', () => {
		const terminal = createMockTerminal([
			...question,
			'⬡ Rovo is thinking.',
			...composer,
		]);
		expect(detector.detectState(terminal, 'waiting_input')).toBe('busy');
	});

	it('ignores an old status in the transcript when the composer is idle', () => {
		const terminal = createMockTerminal([
			'⬡ Rovo is thinking...',
			...composer,
			'╭─ Permission Required ──────╮',
			'Working on a previous task',
			'Model',
			...composer,
		]);
		expect(detector.detectState(terminal, 'busy')).toBe('idle');
	});

	it('does not infer background tasks or team members', () => {
		const terminal = createMockTerminal([]);
		expect(detector.detectBackgroundTask(terminal)).toBe(0);
		expect(detector.detectTeamMembers(terminal)).toBe(0);
	});
});
