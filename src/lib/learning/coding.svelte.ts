import { ZiggoloEngine } from '../sim/engine.svelte';
import { valueError, type SymbolName } from '../sim/firmwareParser';
import { ENVIRONMENT_PRESETS, FIRMWARE_EXAMPLES } from '../sim/presets';
import type { CycleRecording } from '../sim/virtualBus';

const light = 'LUX_DARK_THRESHOLD';
const heat = 'TEMP_WARN_C';
const delay = 'POLL_INTERVAL_MS';

export const challenges = [
	{
		title: 'Change the darkness limit',
		goal: 'Make the board treat a bright office as dark. Change 80.0 to 700.',
		fields: [light],
		question: 'At 640 lux, what color will the light turn?',
		choices: ['Green', 'Purple', 'Red'],
		hint: 'Lux measures brightness. Compare 640 with 700. The board turns purple if the reading is smaller.',
	},
	{
		title: 'Change how often the board checks the sensors',
		goal: 'Change 800 to a different interval. Watch the time between readings in the live monitor.',
		fields: [delay],
		question: 'Compared with 800 milliseconds, how often will readings arrive?',
		choices: ['More often', 'Less often', 'Just as often'],
		hint: 'Try 400 for twice as many checks per second, or 1600 for half as many.',
	},
	{
		title: 'Create a temperature warning',
		goal: 'Raise the limit above 28 °C and still get a warning in a warm room at 32.5 °C.',
		fields: [heat],
		question: 'Will the board show a red warning in this room?',
		choices: ['Yes', 'No'],
		hint: 'Try 30. The warning starts at the limit, including an exact match.',
	},
	{
		title: 'Discover sensor addresses',
		goal: 'Find out which address belongs to the weather sensor. Run a scan, then disconnect and reconnect it.',
		fields: [delay],
		question: 'How many addresses will remain when the weather sensor is unplugged?',
		choices: ['None', 'One', 'Two'],
		hint: 'Compare the list before and after unplugging the weather sensor. The light sensor stays connected.',
	},
	{
		title: 'Build a smart room indicator',
		goal: 'Change both limits. Aim for green in the office, purple at night and red in the warm room. Test all three with the same code.',
		fields: [light, heat],
		question: 'If it is both hot and dark, which color wins?',
		choices: ['Purple', 'Red'],
		hint: 'Try 400 lux and 30 °C. The board checks temperature first, then light.',
	},
] as const;

export const rooms = [
	{ name: 'Office', preset: ENVIRONMENT_PRESETS[0], rule: 'default' },
	{ name: 'Night', preset: ENVIRONMENT_PRESETS[1], rule: 'dark' },
	{ name: 'Warm room', preset: ENVIRONMENT_PRESETS[2], rule: 'heat' },
] as const;

export const explanations = {
	[light]: 'This number tells the board when the room is dark. When the measured light falls below this number, the program changes the LED color.',
	[heat]: 'The LED turns red when the temperature reaches or passes this number in degrees Celsius.',
	[delay]: 'This sets the time between checks. One second is 1,000 milliseconds (ms). Half a second is 500 ms.',
};

function starter(index: number) {
	const code = FIRMWARE_EXAMPLES[index === 3 ? 1 : 0].code;
	const values: Partial<Record<SymbolName, string>> = {};
	for (const field of challenges[index].fields) {
		values[field] = code.match(new RegExp(field + ': \\w+ = ([^;]+);'))![1];
	}
	return { values, prediction: '' };
}

export function addresses(cycle: CycleRecording) {
	return cycle.result.transactions.filter(t => t.ack).map(t => '0x' + t.address.toString(16).toUpperCase());
}

export function roomMatches(cycle: CycleRecording, room: number) {
	const { sampled, decision, sample } = cycle.result;
	const { preset, rule } = rooms[room];
	return cycle.config.mode === 'dashboard' && sample?.bh1750_ok && sample.bme280_ok &&
		sampled.tempC === preset.tempC && sampled.lux === preset.lux && decision.rule === rule;
}

// A separate virtual board keeps drafts, wiring and physical sessions independent.
export class CodingSession {
	board = new ZiggoloEngine(true);
	mode = $state<'guided' | 'full'>('guided');
	index = $state(0);
	drafts = $state(challenges.map((_, i) => starter(i)));
	room = $state(0);
	tested = $state<number[]>([]);
	scanStage = $state(0);
	ran = $state(false);
	finished = $state(false);

	constructor() {
		this.board.env.noiseEnabled = false;
	}

	restoreEditor() {
		try {
			const saved = JSON.parse(localStorage.getItem('ziggolo:guided-editor:v1') ?? 'null');
			if (!saved) return;
			if (saved.mode === 'full') this.mode = 'full';
			if (Number.isInteger(saved.index) && challenges[saved.index]) this.index = saved.index;
			for (const [i, draft] of this.drafts.entries()) {
				for (const field of challenges[i].fields) {
					const value = saved.drafts?.[i]?.values?.[field];
					if (typeof value === 'string') draft.values[field] = value;
				}
			}
		} catch { /* Start with fresh challenges. */ }
	}

	saveEditor() {
		try {
			localStorage.setItem('ziggolo:guided-editor:v1', JSON.stringify({
				mode: this.mode, index: this.index, drafts: this.drafts.map(({ values }) => ({ values }))
			}));
		} catch { /* The practice board still works in memory. */ }
	}

	get challenge() { return challenges[this.index]; }
	get draft() { return this.drafts[this.index]; }
	get example() { return FIRMWARE_EXAMPLES[this.index === 3 ? 1 : 0]; }
	get lines() {
		return this.challenge.fields.map(field => {
			const prefix = this.example.code.match(new RegExp('pub const ' + field + ': \\w+ = '))![0];
			const raw = this.draft.values[field] ?? '';
			return { field, prefix, raw, error: valueError(field, raw) };
		});
	}
	get source() {
		let code = this.example.code;
		for (const { prefix, raw } of this.lines) {
			code = code.replace(new RegExp(prefix + '[^;]*'), () => prefix + raw);
		}
		return code;
	}
	get cycle() {
		return this.ran && this.source === this.board.flashedCode ? this.board.latestCycle : null;
	}
	get interval() {
		const history = this.board.history;
		return history.length < 2 ? null : history.at(-1)!.timestamp - history.at(-2)!.timestamp;
	}
	get passed() {
		const cycle = this.cycle;
		if (!cycle) return false;
		const { config, result } = cycle;
		switch (this.index) {
			case 0: return config.luxDarkThreshold === 700 && result.sample?.lux != null &&
				result.sample.lux < 700 && result.decision.rule === 'dark';
			case 1: {
				const target = config.pollIntervalMs;
				return target !== 800 && this.board.history.some((sample, i, readings) => {
					if (!i) return false;
					const elapsed = sample.timestamp - readings[i - 1].timestamp;
					return Math.abs(elapsed - target) <= Math.max(50, target * 0.1);
				});
			}
			case 2: return config.tempWarnC > 28 && roomMatches(cycle, 2);
			case 3: return config.mode === 'scan' && this.scanStage === 3 && cycle.wiring.cable2Connected;
			case 4: return config.tempWarnC !== 28 && config.luxDarkThreshold !== 80 && this.tested.length === rooms.length;
			default: return false;
		}
	}
	invalidate() {
		this.ran = this.finished = false;
		this.tested = [];
		this.scanStage = 0;
	}
	reset() {
		this.drafts[this.index] = starter(this.index);
		this.invalidate();
		this.loadBoard();
	}
	go(index: number) {
		this.index = index;
		this.invalidate();
	}
	run() {
		if (!this.draft.prediction || this.lines.some(line => line.error)) return;
		this.invalidate();
		this.loadBoard();
		this.ran = true;
		this.record();
	}
	private loadBoard() {
		this.room = this.index === 2 ? 2 : 0;
		this.board.applyPreset(rooms[this.room].preset);
		this.board.powerAndConnectAll();
		this.board.clearHistory();
		this.board.loadLesson(this.source);
	}
	testRoom(index: number) {
		this.room = index;
		this.board.applyPreset(rooms[index].preset);
		this.board.sampleEnvironment();
		this.record();
	}
	toggleWeather() {
		this.board.toggleCable2();
		this.board.sampleEnvironment();
		this.record();
	}
	private record() {
		const cycle = this.cycle;
		if (!cycle) return;
		if (cycle.config.mode === 'scan') {
			const expected = ['0x23,0x76', '0x23', '0x23,0x76'];
			if (addresses(cycle).join(',') === expected[this.scanStage]) this.scanStage++;
		}
		if (roomMatches(cycle, this.room) && !this.tested.includes(this.room)) this.tested.push(this.room);
	}
}

export const coding = new CodingSession();
coding.restoreEditor();

export const experiments = [
	'Try 640 next. Does the LED turn purple when the reading exactly matches the limit?',
	'Try doubling the delay. Compare the times of the next two readings.',
	'Try setting the warning to exactly 32.5 °C. Does the warning still appear?',
	'Try a longer wait between scans. Does it change which sensors respond?',
	'Try a different pair of limits that works in all three rooms.'
];
