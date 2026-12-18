import { afterEach, beforeEach, describe, expect, jest, test } from 'bun:test';
import { ZiggoloEngine } from './engine.svelte';
import { ENVIRONMENT_PRESETS, FIRMWARE_EXAMPLES } from './presets';
import type { TelemetrySample } from './types';

function createFakeSerialPort(options: { writeShouldFail?: boolean } = {}) {
	const encoder = new TextEncoder();
	const decoder = new TextDecoder();
	const written: string[] = [];
	let readController: ReadableStreamDefaultController<Uint8Array> | null = null;
	let closed = false;

	const readable = new ReadableStream<Uint8Array>({
		start(controller) {
			readController = controller;
		},
	});

	const writable = new WritableStream<Uint8Array>({
		write(chunk) {
			if (options.writeShouldFail) {
				throw new Error('Write failure');
			}
			written.push(decoder.decode(chunk));
		},
	});

	const port = {
		readable,
		writable,
		async open() {},
		async close() {
			closed = true;
		},
	};

	return {
		port,
		written,
		get closed() {
			return closed;
		},
		pushLine(line: string) {
			readController?.enqueue(encoder.encode(`${line}\r\n`));
		},
		closeStream() {
			readController?.close();
		},
	};
}

class FakeBroadcastChannel {
	public static instances: FakeBroadcastChannel[] = [];
	public readonly name: string;
	public readonly messages: unknown[] = [];
	public closed = false;

	constructor(name: string) {
		this.name = name;
		FakeBroadcastChannel.instances.push(this);
	}

	postMessage(msg: unknown) {
		this.messages.push(msg);
	}

	close() {
		this.closed = true;
	}
}

async function flushMicrotasks(turns = 15): Promise<void> {
	for (let i = 0; i < turns; i++) {
		await Promise.resolve();
	}
}

const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const originalBroadcastDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'BroadcastChannel');
const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');

describe('ZiggoloEngine', () => {
	let eng: ZiggoloEngine;

	beforeEach(() => {
		jest.useFakeTimers();
		FakeBroadcastChannel.instances = [];
		Object.defineProperty(globalThis, 'BroadcastChannel', {
			value: FakeBroadcastChannel,
			configurable: true,
			writable: true,
		});
		eng = new ZiggoloEngine();
		eng.env.noiseEnabled = false;
	});

	afterEach(() => {
		eng.destroy();
		jest.restoreAllMocks();
		jest.useRealTimers();

		if (originalNavigatorDescriptor) {
			Object.defineProperty(globalThis, 'navigator', originalNavigatorDescriptor);
		} else {
			Reflect.deleteProperty(globalThis, 'navigator');
		}
		if (originalBroadcastDescriptor) {
			Object.defineProperty(globalThis, 'BroadcastChannel', originalBroadcastDescriptor);
		} else {
			Reflect.deleteProperty(globalThis, 'BroadcastChannel');
		}
		if (originalWindowDescriptor) {
			Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
		} else {
			Reflect.deleteProperty(globalThis, 'window');
		}
	});

	test('Blink sessions follow USB LED reports and never carry over to sensor sessions', async () => {
		let fake = createFakeSerialPort();
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
		});
		const board = new ZiggoloEngine();
		board.start();
		const previous = board.latest;
		await board.connectSerial(true);
		expect(board.blinkConnected).toBeTrue();
		expect(board.latest).toBeNull();
		fake.pushLine('{"led":true,"lux":null}');
		await flushMicrotasks();
		expect(board.latest?.program).toBeUndefined();
		await board.disconnectSerial();
		expect(board.blinkConnected).toBeFalse();
		expect(board.latest).toEqual(previous);

		fake = createFakeSerialPort();
		await board.connectSerial();
		fake.pushLine('{"led":false,"lux":null,"bh1750_ok":false,"bme280_ok":false}');
		await flushMicrotasks();
		expect(board.blinkConnected).toBeFalse();
		for (const led of [true, false]) {
			fake.pushLine(JSON.stringify({ program: 'blink', t_ms: led ? 1000 : 1500, led }));
			await flushMicrotasks();
			expect(board.blinkConnected).toBeTrue();
			expect(board.latest?.program).toBe('blink');
			expect(board.latest?.led).toBe(led);
		}
		await board.disconnectSerial();
		expect(board.blinkConnected).toBeFalse();
		board.destroy();
	});

	test('idle startup defers the first virtual sample and broadcast until Playground opens', () => {
		eng.start(false);
		const channel = FakeBroadcastChannel.instances[0];
		jest.advanceTimersByTime(2400);
		expect(eng.history).toHaveLength(0);
		expect(eng.i2cLog).toHaveLength(0);
		expect(eng.serialLines).toHaveLength(0);
		expect(channel.messages).toHaveLength(0);

		eng.setVirtualActive(true);
		expect(eng.history).toHaveLength(1);
		eng.setVirtualActive(false);
		jest.advanceTimersByTime(2400);
		expect(channel.messages).toHaveLength(1);
		eng.setVirtualActive(true);
		eng.setVirtualActive(true);
		jest.advanceTimersByTime(800);
		expect(eng.history).toHaveLength(2);
		expect(channel.messages).toHaveLength(2);
	});

	test('a flash completing off screen waits to sample the new program', () => {
		eng.start();
		eng.code = eng.code.replace('80.0;', '700.0;');
		eng.flashAndRun();
		eng.setVirtualActive(false);
		jest.advanceTimersByTime(2000);
		expect(eng.latestCycle).toBeNull();
		expect(eng.history).toHaveLength(1);
		eng.setVirtualActive(true);
		expect(eng.history).toHaveLength(2);
		expect(eng.latestCycle?.config.luxDarkThreshold).toBe(700);
	});

	test('USB keeps streaming while the Playground is idle and disconnect leaves it idle', async () => {
		const fake = createFakeSerialPort();
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
		});
		const board = new ZiggoloEngine();
		try {
			board.start(false);
			expect(await board.connectSerial()).toBe('connected');
			board.setVirtualActive(true);
			board.setVirtualActive(false);
			fake.pushLine('{"lux":123}');
			await flushMicrotasks();
			expect(board.latest?.lux).toBe(123);
			expect(FakeBroadcastChannel.instances[0].messages).toHaveLength(1);
			await board.disconnectSerial();
			jest.advanceTimersByTime(2400);
			expect(board.history).toHaveLength(0);
			board.setVirtualActive(true);
			expect(board.latest?.source).toBe('virtual');
		} finally {
			board.destroy();
		}
	});

	test('learning suspends only background polling and respects a manual pause', () => {
		eng.start();
		eng.setLearningActive(true);
		eng.start();
		jest.advanceTimersByTime(2400);
		expect(eng.history).toHaveLength(1);
		eng.setLearningActive(false);
		eng.setLearningActive(false);
		jest.advanceTimersByTime(1600);
		expect(eng.history).toHaveLength(3);
		eng.toggleRunPause();
		eng.setLearningActive(true);
		eng.setLearningActive(false);
		jest.advanceTimersByTime(1600);
		expect(eng.history).toHaveLength(3);
	});

	test('boots virtual board on start(), polls on interval, and broadcasts telemetry', () => {
		eng.start();

		expect(eng.running).toBe(true);
		expect(eng.firmwareStatus).toBe('running');
		expect(eng.latest).not.toBeNull();
		expect(eng.history.length).toBe(1);
		expect(eng.i2cLog.length).toBe(7); // initial cycle: 2 BH1750 + 3 BME280 + 2 reads
		expect(eng.serialLines.some((l) => l.text.includes('Booted Adafruit Feather RP2350'))).toBe(
			true
		);
		expect(eng.serialLines.some((l) => l.level === 'json' && l.jsonEntries !== null)).toBe(true);

		expect(FakeBroadcastChannel.instances.length).toBe(1);
		expect(FakeBroadcastChannel.instances[0].name).toBe('ziggolo-telemetry');
		expect(FakeBroadcastChannel.instances[0].messages.length).toBe(1);

		// Calling start() again does not double-boot
		eng.start();
		expect(eng.history.length).toBe(1);

		// Advance one poll interval (800ms)
		jest.advanceTimersByTime(800);
		expect(eng.history.length).toBe(2);
		expect(eng.i2cLog.length).toBe(9);
		expect(FakeBroadcastChannel.instances[0].messages.length).toBe(2);

		// Destroy closes BroadcastChannel and stops polling
		eng.destroy();
		expect(FakeBroadcastChannel.instances[0].closed).toBe(true);
		jest.advanceTimersByTime(2400);
		expect(eng.history.length).toBe(2);
	});

	test('registers window.__ziggolo API when window is present', () => {
		const fakeWin: Record<string, unknown> = {};
		Object.defineProperty(globalThis, 'window', {
			value: fakeWin,
			configurable: true,
			writable: true,
		});

		const winEngine = new ZiggoloEngine();
		winEngine.env.noiseEnabled = false;
		winEngine.start();

		const api = fakeWin.__ziggolo as {
			getLatest: () => TelemetrySample | null;
			getHistory: () => TelemetrySample[];
			setEnvironment: (p: { tempC?: number }) => void;
			reset: () => void;
		};

		expect(api).toBeDefined();
		expect(api.getLatest()).toBe(winEngine.latest);
		expect(api.getHistory().length).toBe(1);

		api.setEnvironment({ tempC: 35.5 });
		expect(winEngine.env.tempC).toBe(35.5);

		const prevResetSeq = winEngine.resetSeq;
		api.reset();
		expect(winEngine.resetSeq).toBe(prevResetSeq + 1);

		winEngine.destroy();
	});

	test('handles cable disconnects, reconnections, and I2C address jumper toggles', () => {
		eng.start();
		expect(eng.bh1750Address).toBe(0x23);
		expect(eng.bme280Address).toBe(0x76);
		expect(eng.bh1750Powered).toBe(true);
		expect(eng.bme280Powered).toBe(true);

		eng.toggleCable2();
		expect(eng.cable2Connected).toBe(false);
		expect(eng.bh1750Powered).toBe(true);
		expect(eng.bme280Powered).toBe(false);

		jest.advanceTimersByTime(800);
		expect(eng.latest?.bh1750_ok).toBe(true);
		expect(eng.latest?.bme280_ok).toBe(false);
		expect(eng.lastI2CError).toContain('BME280');

		eng.toggleCable2();
		expect(eng.bme280Powered).toBe(true);
		jest.advanceTimersByTime(800);
		expect(eng.latest?.bme280_ok).toBe(true);
		expect(eng.lastI2CError).toBeNull();

		eng.toggleCable1();
		expect(eng.bh1750Powered).toBe(false);
		expect(eng.bme280Powered).toBe(false);
		jest.advanceTimersByTime(800);
		expect(eng.latest?.bh1750_ok).toBe(false);
		expect(eng.latest?.bme280_ok).toBe(false);

		eng.toggleCable1();
		eng.toggleBH1750Address();
		expect(eng.bh1750Address).toBe(0x5c);
		eng.toggleBME280Address();
		expect(eng.bme280Address).toBe(0x77);
	});

	test('handles BOOTSEL + RESET UF2 bootloader flow and resume/pause transitions', () => {
		eng.start();
		const initialResetSeq = eng.resetSeq;

		eng.toggleBootsel();
		expect(eng.bootselPressed).toBe(true);
		eng.pressReset();

		expect(eng.resetSeq).toBe(initialResetSeq + 1);
		expect(eng.bootloaderMode).toBe(true);
		expect(eng.running).toBe(false);
		expect(eng.firmwareStatus).toBe('bootloader');
		expect(eng.serialLines.at(-1)?.text).toContain('Simulated RP2350 USB bootloader');
		expect(eng.neoPixel).toEqual({ r: 0, g: 140, b: 255 });

		// enterBootloader is a no-op if already in bootloader mode
		eng.enterBootloader();
		expect(eng.resetSeq).toBe(initialResetSeq + 1);

		// toggleRunPause exits bootloader and boots virtual board
		eng.toggleRunPause();
		expect(eng.bootloaderMode).toBe(false);
		expect(eng.running).toBe(true);
		expect(eng.firmwareStatus).toBe('running');

		// Pause halts loop
		const historyBeforePause = eng.history.length;
		eng.toggleRunPause();
		expect(eng.running).toBe(false);
		expect(eng.firmwareStatus).toBe('paused');
		jest.advanceTimersByTime(2400);
		expect(eng.history.length).toBe(historyBeforePause);

		// Resume restarts loop
		eng.toggleRunPause();
		expect(eng.running).toBe(true);
		expect(eng.firmwareStatus).toBe('running');
		jest.advanceTimersByTime(800);
		expect(eng.history.length).toBe(historyBeforePause + 1);

		// enterBootloader shortcut from running state
		eng.enterBootloader();
		expect(eng.bootloaderMode).toBe(true);
		expect(eng.bootselPressed).toBe(true);
	});

	test('reset and power cycles always restart flashed firmware, including during a pending flash', () => {
		const original = eng.code;
		eng.code = original.replace('80.0;', '700;');
		eng.start();
		expect(eng.parsedConfig.luxDarkThreshold).toBe(80);
		eng.flashAndRun();
		eng.code = original.replace('80.0;', '900;');
		eng.pressReset();
		jest.advanceTimersByTime(300);
		expect(eng.latestCycle?.config.luxDarkThreshold).toBe(700);
		eng.powerOff();
		eng.powerOn();
		expect(eng.parsedConfig.luxDarkThreshold).toBe(700);
		expect(eng.draftConfig.luxDarkThreshold).toBe(900);
		expect(eng.hasUnflashedChanges).toBe(true);
	});

	test('scan never replaces or runs unflashed edits in either example', async () => {
		eng.start();
		eng.code += '\n// unpublished';
		const desktop = eng.code;
		eng.drafts.open('i2c_bus_scan');
		eng.code = 'unfinished scanner';
		await eng.runConsoleCommand('scan');
		jest.advanceTimersByTime(260);
		expect(eng.parsedConfig.mode).toBe('scan');
		expect(eng.code).toBe('unfinished scanner');
		eng.drafts.open('sensor_dashboard');
		await eng.runConsoleCommand('scan');
		expect(eng.code).toBe(desktop);
		expect(eng.hasUnflashedChanges).toBe(true);
	});

	test('tracks unflashed edits, switches firmware examples, and flashes after 260ms', () => {
		eng.start();
		expect(eng.hasUnflashedChanges).toBe(false);

		eng.code = eng.code.replace('POLL_INTERVAL_MS: u32 = 800', 'POLL_INTERVAL_MS: u32 = 400');
		expect(eng.hasUnflashedChanges).toBe(true);
		expect(eng.draftConfig.pollIntervalMs).toBe(400);
		expect(eng.parsedConfig.pollIntervalMs).toBe(800);

		eng.flashAndRun();
		expect(eng.firmwareStatus).toBe('flashing');
		expect(eng.hasUnflashedChanges).toBe(false);
		expect(eng.parsedConfig.pollIntervalMs).toBe(400);

		jest.advanceTimersByTime(260);
		expect(eng.firmwareStatus).toBe('running');
		expect(eng.running).toBe(true);

		// Switch to I2C Bus Scanner example and verify scan LED turn-off timer
		eng.selectExample('i2c_bus_scan');
		expect(eng.activeExampleId).toBe('i2c_bus_scan');
		jest.advanceTimersByTime(260);
		expect(eng.parsedConfig.mode).toBe('scan');
		expect(eng.latest).toBeNull();
		expect(eng.redLedOn).toBe(true);

		jest.advanceTimersByTime(180);
		expect(eng.redLedOn).toBe(false);

		// Unknown example ID is ignored safely
		eng.selectExample('does_not_exist');
		expect(eng.activeExampleId).toBe('i2c_bus_scan');
	});

	test('applies presets, runs virtual console commands, and clears buffers', async () => {
		eng.start();

		const storm = ENVIRONMENT_PRESETS.find((p) => p.id === 'storm-front')!;
		eng.applyPreset(storm);
		expect(eng.env.tempC).toBe(storm.tempC);
		expect(eng.env.pressHpa).toBe(storm.pressHpa);

		await eng.runConsoleCommand('   ');
		await eng.runConsoleCommand('led on');
		expect(eng.redLedOn).toBe(true);

		await eng.runConsoleCommand('led off');
		expect(eng.redLedOn).toBe(false);

		await eng.runConsoleCommand('status');
		expect(eng.serialLines.at(-1)?.text).toContain('RP2350=running');

		await eng.runConsoleCommand('clear');
		expect(eng.serialLines).toEqual([]);

		eng.clearI2CLog();
		expect(eng.i2cLog).toEqual([]);

		eng.clearHistory();
		expect(eng.history).toEqual([]);
		expect(eng.latest).toBeNull();
	});

	test('enforces ring-buffer limits on history (120), i2cLog (80), and serialLines (180)', () => {
		eng.start();

		// Advance 200 ticks (800ms each) to exceed all three ring-buffer caps
		jest.advanceTimersByTime(200 * 800);
		expect(eng.history.length).toBe(120);
		expect(eng.i2cLog.length).toBe(80);
		expect(eng.serialLines.length).toBe(180);

		// Verify i2cLog is ordered newest-first (descending IDs)
		expect(eng.i2cLog[0].id).toBeGreaterThan(eng.i2cLog[1].id);
	});

	test('exports CSV with header, ISO timestamps, and blank cells for null readings', () => {
		eng.start();
		eng.toggleCable2(); // disconnect BME280 so temp/hum/press become null on next cycle
		jest.advanceTimersByTime(800);

		const csv = eng.exportCSV();
		const lines = csv.split('\n');
		expect(lines[0]).toBe('timestamp_iso,t_ms,source,temp_c,hum_pct,press_hpa,lux,led,neopixel');
		expect(lines.length).toBe(3); // header + 2 samples

		const row1Cols = lines[1].split(',');
		expect(row1Cols[2]).toBe('virtual');
		expect(Number(row1Cols[3])).toBeCloseTo(23.4, 0);

		const row2Cols = lines[2].split(',');
		expect(row2Cols[3]).toBe('');
		expect(row2Cols[4]).toBe('');
		expect(row2Cols[5]).toBe('');
		expect(Number(row2Cols[6])).toBeCloseTo(640, 0);
	});

	test('handles Web Serial unsupported error, live NDJSON telemetry, partial NACKs, and commands', async () => {
		// Case 1: Web Serial unsupported
		Object.defineProperty(globalThis, 'navigator', {
			value: {},
			configurable: true,
			writable: true,
		});
		const noSerialEngine = new ZiggoloEngine();
		await noSerialEngine.connectSerial();
		expect(noSerialEngine.serialConnected).toBe(false);
		expect(noSerialEngine.serialLines.at(-1)?.level).toBe('error');
		expect(noSerialEngine.serialLines.at(-1)?.text).toContain('Web Serial API is not supported');
		noSerialEngine.destroy();

		// Case 2: Connected real hardware over Web Serial
		const fake = createFakeSerialPort();
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
			writable: true,
		});

		const serialEngine = new ZiggoloEngine();
		serialEngine.start();
		const virtualHistory = [...serialEngine.history];
		const virtualLed = { ...serialEngine.neoPixel };
		expect(virtualHistory.length).toBeGreaterThan(0);
		await serialEngine.connectSerial();

		expect(serialEngine.serialConnected).toBe(true);
		expect(serialEngine.sourceMode).toBe('serial');
		expect(serialEngine.history).toEqual([]);
		expect(serialEngine.latest).toBeNull();
		expect(serialEngine.serialLines.every((line) => line.level !== 'json')).toBe(true);
		fake.pushLine('{"status":"ready"}');
		await flushMicrotasks();
		expect(serialEngine.latest).toBeNull();
		serialEngine.env.dynamicWave = true;
		serialEngine.beginLightExperiment();

		// Valid NDJSON sample with both sensors OK
		fake.pushLine(
			JSON.stringify({
				t_ms: 4200,
				temp_c: 26.25,
				hum_pct: 52.3,
				press_hpa: 1012.8,
				lux: 410.5,
				led: false,
				neopixel: '#ff4444',
				bh1750_ok: true,
				bme280_ok: true,
			})
		);
		await flushMicrotasks();

		expect(serialEngine.latest?.source).toBe('serial');
		expect(serialEngine.latest?.t_ms).toBe(4200);
		expect(serialEngine.latest?.temp_c).toBe(26.25);
		expect(serialEngine.latest?.lux).toBe(410.5);
		const message = serialEngine.latestBoardMessage;
		expect(JSON.parse(message!)).toMatchObject({ lux: 410.5, t_ms: 4200 });
		fake.pushLine('{"status":"ready"}');
		await flushMicrotasks();
		expect(serialEngine.latestBoardMessage).toBe(message);
		expect(serialEngine.lightExperimentReading).toBeNull();
		serialEngine.endLightExperiment();
		expect(serialEngine.env.dynamicWave).toBe(true);
		expect(serialEngine.latest?.led).toBe(false);
		expect(serialEngine.latest?.neopixel).toBe('#ff4444');
		expect(serialEngine.neoPixel).toEqual(virtualLed);
		expect(serialEngine.history.map((sample) => sample.source)).toEqual(['serial']);
		expect(serialEngine.exportCSV()).not.toContain(',virtual,');

		fake.pushLine(JSON.stringify({ hum_pct: 55, press_hpa: 1012.3 }));
		await flushMicrotasks();
		expect(serialEngine.latest?.hum_pct).toBe(55);
		expect(serialEngine.latest?.press_hpa).toBe(1012.3);
		expect(serialEngine.latest?.temp_c).toBeNull();
		fake.pushLine(JSON.stringify({ hum_pct: 120 }));
		await flushMicrotasks();
		expect(serialEngine.latest?.hum_pct).toBeNull();
		expect(serialEngine.latest?.bme280_ok).toBeFalse();

		// Partial sensor failure (explicit bme280_ok: false, negative lux rejected)
		fake.pushLine(
			JSON.stringify({
				temp_c: 25,
				hum_pct: 50,
				press_hpa: 0,
				lux: -5,
				bme280_ok: false,
			})
		);
		await flushMicrotasks();

		expect(serialEngine.latest?.bme280_ok).toBe(false);
		expect(serialEngine.latest?.temp_c).toBeNull();
		expect(serialEngine.latest?.hum_pct).toBeNull();
		expect(serialEngine.latest?.press_hpa).toBeNull();
		expect(serialEngine.latest?.bh1750_ok).toBe(false);
		expect(serialEngine.latest?.lux).toBeNull();
		expect(serialEngine.latest?.led).toBeNull();
		expect(serialEngine.latest?.neopixel).toBeNull();

		// Malformed JSON falls back to plain rx line
		fake.pushLine('{broken json');
		await flushMicrotasks();
		expect(serialEngine.serialLines.at(-1)?.level).toBe('rx');
		expect(serialEngine.serialLines.at(-1)?.text).toBe('{broken json');

		// Plain text serial line
		fake.pushLine('Booting MicroZig...');
		await flushMicrotasks();
		expect(serialEngine.serialLines.at(-1)?.level).toBe('rx');

		// Console commands forward to USB Serial when connected
		await serialEngine.runConsoleCommand('status');
		expect(fake.written).toContain('status\r\n');

		// Disconnect switches back to virtual board
		await serialEngine.disconnectSerial();
		expect(serialEngine.latestBoardMessage).toBeNull();
		expect(serialEngine.serialConnected).toBe(false);
		expect(serialEngine.sourceMode).toBe('virtual');
		expect(fake.closed).toBe(true);
		expect(serialEngine.history).toEqual(virtualHistory);
		expect(serialEngine.exportCSV()).not.toContain(',serial,');
		expect(serialEngine.serialLines.some((line) => line.text === 'Booting MicroZig...')).toBe(false);

		serialEngine.destroy();
	});

	test('requests a port only on connect, ignores duplicate attempts, and leaves cancelled or failed connections in simulation', async () => {
		let requestCount = 0;
		let rejectChooser: (reason: Error) => void = () => {};
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: () => {
				requestCount += 1;
				return new Promise((_resolve, reject) => { rejectChooser = reject; });
			} } },
			configurable: true,
		});
		const serialEngine = new ZiggoloEngine();
		serialEngine.start();
		const latest = serialEngine.latest;
		expect(requestCount).toBe(0);

		const cancelled = serialEngine.connectSerial();
		expect(serialEngine.serialConnecting).toBe(true);
		await serialEngine.connectSerial();
		expect(requestCount).toBe(1);
		rejectChooser(new DOMException('Chooser dismissed', 'NotFoundError'));
		expect(await cancelled).toBe('cancelled');
		expect(serialEngine.serialConnecting).toBe(false);
		expect(serialEngine.serialError).toBeNull();

		const failed = serialEngine.connectSerial();
		rejectChooser(new Error('Permission denied'));
		expect(await failed).toBe('error');
		expect(serialEngine.serialError).toBe('Permission denied');
		expect(serialEngine.sourceMode).toBe('virtual');
		expect(serialEngine.latest).toEqual(latest);
		serialEngine.destroy();
	});

	test('preserves virtual power, wiring, pause, and drafts across real board sessions', async () => {
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => createFakeSerialPort().port } },
			configurable: true,
		});
		const serialEngine = new ZiggoloEngine();
		serialEngine.enterGuidedInitialState();
		serialEngine.env.lux = 220;
		serialEngine.code += '\n// My draft';
		await serialEngine.connectSerial();
		serialEngine.powerOn();
		serialEngine.toggleCable1();
		serialEngine.flashAndRun();
		expect(serialEngine.serialConnected).toBe(true);
		await serialEngine.disconnectSerial();
		expect(serialEngine.usbConnected).toBe(false);
		expect(serialEngine.cable1Connected).toBe(false);
		expect(serialEngine.firmwareStatus).toBe('unpowered');
		expect(serialEngine.latest).toBeNull();
		expect(serialEngine.env.lux).toBe(220);
		expect(serialEngine.code.endsWith('// My draft')).toBe(true);
		serialEngine.powerOn();
		serialEngine.toggleRunPause();
		const pausedHistory = serialEngine.history.length;
		await serialEngine.connectSerial();
		await serialEngine.disconnectSerial();
		jest.advanceTimersByTime(1600);
		expect(serialEngine.firmwareStatus).toBe('paused');
		expect(serialEngine.history).toHaveLength(pausedHistory);
		serialEngine.destroy();
	});

	test('warns when writing console command to failing/read-only serial port', async () => {
		const fake = createFakeSerialPort({ writeShouldFail: true });
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
			writable: true,
		});

		const serialEngine = new ZiggoloEngine();
		await serialEngine.connectSerial();
		await serialEngine.runConsoleCommand('ping');

		expect(serialEngine.serialLines.at(-1)?.level).toBe('warn');
		expect(serialEngine.serialLines.at(-1)?.text).toContain('Could not write to USB Serial port');
		serialEngine.destroy();
	});

	test('returns to virtual polling automatically when physical serial stream drops unexpectedly', async () => {
		const fake = createFakeSerialPort();
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
			writable: true,
		});

		const serialEngine = new ZiggoloEngine();
		serialEngine.start();
		await serialEngine.connectSerial();
		expect(serialEngine.sourceMode).toBe('serial');

		const historyBeforeDrop = serialEngine.history.length;
		fake.closeStream();
		await flushMicrotasks(25);

		expect(serialEngine.serialConnected).toBe(false);
		expect(serialEngine.sourceMode).toBe('virtual');
		expect(serialEngine.serialConnectionLost).toBe(true);
		expect(serialEngine.serialLines.some((l) => l.text.includes('Switched back to Virtual'))).toBe(
			true
		);

		jest.advanceTimersByTime(800);
		expect(serialEngine.history.length).toBeGreaterThan(historyBeforeDrop);
		serialEngine.destroy();
	});

	test('resumes a pending virtual flash only after the real board disconnects', async () => {
		const fake = createFakeSerialPort();
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
		});

		const serialEngine = new ZiggoloEngine();
		serialEngine.start();
		const simulatedSamples = serialEngine.history.length;
		serialEngine.flashAndRun();
		expect(await serialEngine.connectSerial()).toBe('connected');

		jest.advanceTimersByTime(800);
		expect(serialEngine.firmwareStatus).toBe('flashing');
		expect(serialEngine.history).toHaveLength(0);

		await serialEngine.disconnectSerial();
		jest.advanceTimersByTime(259);
		expect(serialEngine.firmwareStatus).toBe('flashing');
		expect(serialEngine.history).toHaveLength(simulatedSamples);

		jest.advanceTimersByTime(1);
		expect(serialEngine.firmwareStatus).toBe('running');
		expect(serialEngine.history).toHaveLength(simulatedSamples + 1);
		serialEngine.destroy();
	});

	test('does not restart virtual polling when destroy() disconnects an active serial session', async () => {
		const fake = createFakeSerialPort();
		Object.defineProperty(globalThis, 'navigator', {
			value: { serial: { requestPort: async () => fake.port } },
			configurable: true,
			writable: true,
		});

		const serialEngine = new ZiggoloEngine();
		serialEngine.start();
		const virtualHistory = [...serialEngine.history];
		await serialEngine.connectSerial();

		serialEngine.destroy();
		await flushMicrotasks(25);

		jest.advanceTimersByTime(4000);
		expect(serialEngine.history).toEqual(virtualHistory);
		expect(fake.closed).toBe(true);
	});

	test('supports guided unpowered initial state, USB-C power toggling, and powerAndConnectAll()', () => {
		eng.enterGuidedInitialState();
		expect(eng.usbConnected).toBe(false);
		expect(eng.cable1Connected).toBe(false);
		expect(eng.cable2Connected).toBe(false);
		expect(eng.running).toBe(false);
		expect(eng.firmwareStatus).toBe('unpowered');
		expect(eng.bh1750Powered).toBe(false);
		expect(eng.bme280Powered).toBe(false);

		// Calling start() while unpowered does not boot or poll
		eng.start();
		expect(eng.running).toBe(false);
		expect(eng.history.length).toBe(0);
		jest.advanceTimersByTime(2400);
		expect(eng.history.length).toBe(0);

		// Reset while unpowered is safely ignored
		const resetBefore = eng.resetSeq;
		eng.pressReset();
		expect(eng.resetSeq).toBe(resetBefore);

		// Plugging in USB-C boots the board
		eng.toggleUsbPower();
		expect(eng.usbConnected).toBe(true);
		expect(eng.running).toBe(true);
		expect(eng.firmwareStatus).toBe('running');
		expect(eng.bh1750Powered).toBe(false); // Cable #1 still unplugged

		// Plugging in Cable #1 powers BH1750 only
		eng.toggleCable1();
		expect(eng.bh1750Powered).toBe(true);
		expect(eng.bme280Powered).toBe(false);

		// Unplugging USB power turns off board and downstream sensors
		eng.powerOff();
		expect(eng.usbConnected).toBe(false);
		expect(eng.firmwareStatus).toBe('unpowered');
		expect(eng.bh1750Powered).toBe(false);
		expect(eng.neoPixel).toEqual({ r: 0, g: 0, b: 0 });

		// powerAndConnectAll powers on and connects both cables
		eng.powerAndConnectAll();
		expect(eng.usbConnected).toBe(true);
		expect(eng.cable1Connected).toBe(true);
		expect(eng.cable2Connected).toBe(true);
		expect(eng.bh1750Powered).toBe(true);
		expect(eng.bme280Powered).toBe(true);
		expect(eng.running).toBe(true);
	});

	test('uses deterministic introductory readings and resumes the saved noise and wave preferences on exit', () => {
		const random = jest.spyOn(Math, 'random').mockReturnValue(0.9);
		eng.env.noiseEnabled = true;
		eng.env.dynamicWave = true;
		eng.env.lux = 25;
		eng.start();
		random.mockClear();

		eng.beginLightExperiment();
		jest.advanceTimersByTime(3 * eng.parsedConfig.pollIntervalMs);
		expect(random).not.toHaveBeenCalled();
		expect(eng.history.slice(-4).map((sample) => sample.lux)).toEqual([25, 25, 25, 25]);
		expect(eng.lightExperimentReading?.ledHex).toBe('#6c63ff');

		eng.endLightExperiment();
		expect(eng.lightExperimentReading).toBeNull();
		expect(eng.env.noiseEnabled).toBe(true);
		expect(eng.env.dynamicWave).toBe(true);
		expect(eng.latest?.lux).not.toBe(25);
		expect(random).toHaveBeenCalled();

		eng.env.noiseEnabled = false;
		eng.env.dynamicWave = false;
		random.mockClear();
		eng.beginLightExperiment();
		eng.endLightExperiment();
		expect(eng.env.noiseEnabled).toBe(false);
		expect(eng.env.dynamicWave).toBe(false);
		expect(eng.latest?.lux).toBe(25);
		expect(random).not.toHaveBeenCalled();
	});

	test('uses the flashed light threshold and isolates the lesson from temperature and scan modes', () => {
		eng.env.tempC = 40;
		eng.env.lux = 500;
		eng.start();
		eng.code = eng.code.replace('LUX_DARK_THRESHOLD: f32 = 80.0', 'LUX_DARK_THRESHOLD: f32 = 500.0');
		eng.flashAndRun();
		jest.advanceTimersByTime(260);
		expect(eng.latest?.neopixel).toBe('#ff4444');

		eng.beginLightExperiment();
		expect(eng.lightExperimentReading).toEqual({
			roomLux: 500,
			sensorLux: 500,
			thresholdLux: 500,
			ledHex: '#10d694',
		});
		eng.env.lux = 499;
		expect(eng.lightExperimentReading).toBeNull();
		eng.refreshLightExperiment();
		expect(eng.lightExperimentReading?.sensorLux).toBe(499.2);
		expect(eng.lightExperimentReading?.ledHex).toBe('#6c63ff');
		eng.endLightExperiment();
		expect(eng.latest?.neopixel).toBe('#ff4444');
		expect(eng.parsedConfig.luxDarkThreshold).toBe(500);

		eng.selectExample('i2c_bus_scan');
		jest.advanceTimersByTime(260);
		eng.code += '\n// Draft comment';
		eng.beginLightExperiment();
		expect(eng.lightExperimentReading?.sensorLux).toBe(499.2);
		expect(eng.parsedConfig.mode).toBe('scan');
		expect(eng.hasUnflashedChanges).toBe(true);
		eng.endLightExperiment();
		expect(eng.latest).toBeNull();
		expect(eng.serialLines.at(-1)?.text).toContain('[I2C1 Scan');
		expect(eng.hasUnflashedChanges).toBe(true);
	});

	test('requires a new valid sample after disconnecting or changing the light sensor address', () => {
		eng.start();
		eng.beginLightExperiment();
		expect(eng.lightExperimentReading?.sensorLux).toBe(640);
		eng.toggleCable1();
		expect(eng.lightExperimentReading).toBeNull();
		eng.env.lux = 25;
		eng.refreshLightExperiment();
		expect(eng.lightExperimentReading).toBeNull();

		eng.toggleCable1();
		expect(eng.lightExperimentReading).toBeNull();
		eng.toggleBH1750Address();
		jest.advanceTimersByTime(eng.parsedConfig.pollIntervalMs);
		expect(eng.lightExperimentReading).toBeNull();
		eng.toggleBH1750Address();
		jest.advanceTimersByTime(eng.parsedConfig.pollIntervalMs);
		expect(eng.lightExperimentReading?.sensorLux).toBe(25);

		eng.toggleRunPause();
		expect(eng.lightExperimentReading).toBeNull();
		eng.refreshLightExperiment();
		expect(eng.lightExperimentReading).toBeNull();
	});
});
