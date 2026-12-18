import type { I2CTransaction, SerialLine, TelemetrySample } from './types';
import type { NewI2CTransaction } from './virtualBus';
import { boardSample, parseObject } from './telemetry';

const MAX_HISTORY = 120;
const MAX_SERIAL_LINES = 180;
const MAX_I2C_LOG = 80;

// Each source owns its samples and console, so USB sessions leave virtual history intact.
export class Readings {
	latest = $state<TelemetrySample | null>(null);
	history = $state<TelemetrySample[]>([]);
	serialLines = $state<SerialLine[]>([]);
	message = $state<string | null>(null);
	private serialSeq = 1;

	record(sample: TelemetrySample, message: string | null = null) {
		this.latest = sample;
		this.history = [...this.history.slice(-(MAX_HISTORY - 1)), sample];
		this.message = message;
	}

	clearHistory() {
		this.history = [];
		this.latest = null;
		this.message = null;
	}

	append(level: SerialLine['level'], text: string, json = level === 'json' ? parseObject(text) : null) {
		const d = new Date();
		const timestamp = d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
		const jsonEntries = json ? Object.entries(json) : null;
		this.serialLines = [
			...this.serialLines.slice(-(MAX_SERIAL_LINES - 1)),
			{ id: this.serialSeq++, timestamp, level, text, jsonEntries },
		];
	}
}

// A new session starts with an empty console and a fresh USB time origin.
export class SerialSession extends Readings {
	private readonly connectedAt = Date.now();
	blink = $state(false);

	constructor(blinkOnly = false) {
		super();
		this.blink = blinkOnly;
	}

	receive(line: string): TelemetrySample | null {
		const parsed = parseObject(line);
		if (!parsed) {
			this.append('rx', line);
			return null;
		}
		this.append('json', line, parsed);
		const sample = boardSample(parsed, this.connectedAt, Date.now());
		if (sample?.program === 'blink') this.blink = true;
		if (sample) this.record(sample, line);
		return sample;
	}
}

export class BusLog {
	frames = $state<I2CTransaction[]>([]);
	private sequence = 1;

	append(transactions: NewI2CTransaction[]) {
		const stamped: I2CTransaction[] = transactions.map(tx => ({
			id: this.sequence++, bus: 'I2C1', ...tx,
		}));
		this.frames = [...stamped.reverse(), ...this.frames].slice(0, MAX_I2C_LOG);
	}
}
