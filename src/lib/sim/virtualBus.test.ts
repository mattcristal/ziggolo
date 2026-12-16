import { describe, expect, it } from 'bun:test';
import { VirtualI2CBoard, type BusWiringState } from './virtualBus';
import type { EnvironmentState, ParsedFirmwareConfig } from './types';

const defaultWiring: BusWiringState = {
	cable1Connected: true,
	cable2Connected: true,
	bh1750AddrHigh: false,
	bme280SdoHigh: false,
};

const defaultEnv: EnvironmentState = {
	tempC: 23.4,
	humPct: 46.0,
	pressHpa: 1015.2,
	lux: 640,
	noiseEnabled: false,
	dynamicWave: false,
};

const defaultConfig: ParsedFirmwareConfig = {
	mode: 'dashboard',
	pollIntervalMs: 800,
	bh1750Addr: 0x23,
	bme280Addr: 0x76,
	tempWarnC: 28.0,
	luxDarkThreshold: 80.0,
};

describe('VirtualI2CBoard', () => {
	it('initializes BH1750 and BME280 on first cycle and streams valid telemetry', () => {
		const board = new VirtualI2CBoard();
		const res = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 1000,
			nowMs: 1700000000000,
			currentRedLedOn: false,
		});

		expect(res.lastI2CError).toBeNull();
		expect(res.redLedOn).toBe(true);
		expect(res.sample).not.toBeNull();
		expect(res.sample?.bh1750_ok).toBe(true);
		expect(res.sample?.bme280_ok).toBe(true);
		expect(res.sample?.lux).toBeCloseTo(640, 0);
		expect(res.sample?.temp_c).toBeCloseTo(23.4, 0);
		expect(res.sample?.neopixel).toBe('#10d694');
		// 2 BH1750 init + 3 BME280 init + 1 BH1750 read + 1 BME280 burst = 7
		expect(res.transactions.length).toBe(7);
		expect(res.transactions.every((t) => t.ack)).toBe(true);

		// Second cycle skips init frames
		const res2 = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 1800,
			nowMs: 1700000000800,
			currentRedLedOn: res.redLedOn,
		});
		expect(res2.transactions.length).toBe(2);
		expect(res2.redLedOn).toBe(false);
	});

	it('triggers NACK errors and pink NeoPixel when Cable #1 is unplugged', () => {
		const board = new VirtualI2CBoard();
		const res = board.runCycle({
			config: defaultConfig,
			wiring: { ...defaultWiring, cable1Connected: false },
			env: defaultEnv,
			uptimeMs: 500,
			nowMs: 1700000000500,
			currentRedLedOn: false,
		});

		expect(res.lastI2CError).toContain('0x23');
		expect(res.lastI2CError).toContain('0x76');
		expect(res.sample?.bh1750_ok).toBe(false);
		expect(res.sample?.bme280_ok).toBe(false);
		expect(res.sample?.lux).toBeNull();
		expect(res.sample?.temp_c).toBeNull();
		expect(res.neoPixel).toEqual({ r: 244, g: 63, b: 94 });
		expect(res.serialEvents.some((e) => e.level === 'error')).toBe(true);
	});

	it('drops only BME280 when Cable #2 is unplugged and hot-recovers only BME280 on reconnect', () => {
		const board = new VirtualI2CBoard();
		// Boot with both connected
		board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 100,
			nowMs: 1700000000100,
			currentRedLedOn: false,
		});

		// Unplug Cable #2
		board.onCable2Disconnected();
		const dropped = board.runCycle({
			config: defaultConfig,
			wiring: { ...defaultWiring, cable2Connected: false },
			env: defaultEnv,
			uptimeMs: 500,
			nowMs: 1700000000500,
			currentRedLedOn: false,
		});

		expect(dropped.sample?.bh1750_ok).toBe(true);
		expect(dropped.sample?.bme280_ok).toBe(false);
		expect(dropped.lastI2CError).toContain('BME280');

		// Reconnect Cable #2 -> re-initializes BME280 (3 writes) + 2 reads = 5 transactions
		const recovered = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 900,
			nowMs: 1700000000900,
			currentRedLedOn: false,
		});
		expect(recovered.sample?.bh1750_ok).toBe(true);
		expect(recovered.sample?.bme280_ok).toBe(true);
		expect(recovered.lastI2CError).toBeNull();
		expect(recovered.transactions.length).toBe(5);
	});

	it('re-initializes both sensors after onCable1Disconnected() and resetAll()', () => {
		const board = new VirtualI2CBoard();
		board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 100,
			nowMs: 1700000000100,
			currentRedLedOn: false,
		});

		board.onCable1Disconnected();
		const afterCable1 = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 500,
			nowMs: 1700000000500,
			currentRedLedOn: false,
		});
		expect(afterCable1.transactions.length).toBe(7);

		board.resetAll();
		const afterReset = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 900,
			nowMs: 1700000000900,
			currentRedLedOn: false,
		});
		expect(afterReset.transactions.length).toBe(7);
	});

	it('detects I2C address mismatch and succeeds when firmware matches alt jumpers (0x5C & 0x77)', () => {
		const board = new VirtualI2CBoard();
		const bhMismatch = board.runCycle({
			config: defaultConfig,
			wiring: { ...defaultWiring, bh1750AddrHigh: true },
			env: defaultEnv,
			uptimeMs: 500,
			nowMs: 1700000000500,
			currentRedLedOn: false,
		});

		expect(bhMismatch.sample?.bh1750_ok).toBe(false);
		expect(bhMismatch.sample?.bme280_ok).toBe(true);
		expect(bhMismatch.lastI2CError).toContain('BH1750');

		const bmeMismatch = board.runCycle({
			config: defaultConfig,
			wiring: { ...defaultWiring, bme280SdoHigh: true },
			env: defaultEnv,
			uptimeMs: 600,
			nowMs: 1700000000600,
			currentRedLedOn: false,
		});
		expect(bmeMismatch.sample?.bme280_ok).toBe(false);
		expect(bmeMismatch.lastI2CError).toContain('BME280');

		// Matching alt addresses succeeds cleanly
		const matchedAlt = board.runCycle({
			config: { ...defaultConfig, bh1750Addr: 0x5c, bme280Addr: 0x77 },
			wiring: { ...defaultWiring, bh1750AddrHigh: true, bme280SdoHigh: true },
			env: defaultEnv,
			uptimeMs: 700,
			nowMs: 1700000000700,
			currentRedLedOn: false,
		});
		expect(matchedAlt.sample?.bh1750_ok).toBe(true);
		expect(matchedAlt.sample?.bme280_ok).toBe(true);
		expect(matchedAlt.lastI2CError).toBeNull();
	});

	it('maps NeoPixel color to temp warning and dark thresholds', () => {
		const board = new VirtualI2CBoard();
		const hot = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: { ...defaultEnv, tempC: 31.0 },
			uptimeMs: 500,
			nowMs: 1700000000500,
			currentRedLedOn: false,
		});
		expect(hot.neoPixel).toEqual({ r: 255, g: 68, b: 68 });

		const dark = board.runCycle({
			config: defaultConfig,
			wiring: defaultWiring,
			env: { ...defaultEnv, tempC: 21.0, lux: 20 },
			uptimeMs: 1000,
			nowMs: 1700000001000,
			currentRedLedOn: false,
		});
		expect(dark.neoPixel).toEqual({ r: 108, g: 99, b: 255 });
	});

	it('withholds the comfort score when a sensor is missing', () => {
		const result = new VirtualI2CBoard().runCycle({
			config: { ...defaultConfig, mode: 'comfort' },
			wiring: { ...defaultWiring, cable2Connected: false },
			env: defaultEnv, uptimeMs: 500, nowMs: 500, currentRedLedOn: false,
		});
		expect(result.decision.rule).toBe('missing');
		expect(JSON.parse(result.serialEvents[0].text).comfort).toBeNull();
		expect(result.sample?.lux).not.toBeNull();
	});

	it('computes comfort score, forces red LED on alert (<60), and emits comfort JSON in comfort mode', () => {
		const board = new VirtualI2CBoard();
		const comfy = board.runCycle({
			config: { ...defaultConfig, mode: 'comfort' },
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 500,
			nowMs: 1700000000500,
			currentRedLedOn: true,
		});
		expect(comfy.redLedOn).toBe(false);
		expect(comfy.neoPixel).toEqual({ r: 16, g: 214, b: 148 });
		const comfyPayload = JSON.parse(comfy.serialEvents[0].text) as Record<string, unknown>;
		expect(comfyPayload.comfort).toBe(100);
		expect(comfyPayload.status).toBe('Optimal');

		// Poor environment (hot + humid + dark) forces red LED ON even when toggling from true -> false
		const alert = board.runCycle({
			config: { ...defaultConfig, mode: 'comfort' },
			wiring: defaultWiring,
			env: { ...defaultEnv, tempC: 36, humPct: 90, lux: 5 },
			uptimeMs: 1100,
			nowMs: 1700000001100,
			currentRedLedOn: true,
		});
		expect(alert.redLedOn).toBe(true);
		expect(alert.neoPixel).toEqual({ r: 251, g: 78, b: 106 });
		const alertPayload = JSON.parse(alert.serialEvents[0].text) as Record<string, unknown>;
		expect(alertPayload.status).toBe('Alert');
		expect(Number(alertPayload.comfort)).toBeLessThan(55);
	});

	it('runs I2C bus scan mode for 2 devices (green), 1 device (amber), and 0 devices (red)', () => {
		const board = new VirtualI2CBoard();

		// 2 devices found (with BH1750 on alt 0x5C)
		const two = board.runCycle({
			config: { ...defaultConfig, mode: 'scan' },
			wiring: { ...defaultWiring, bh1750AddrHigh: true },
			env: defaultEnv,
			uptimeMs: 1200,
			nowMs: 1700000001200,
			currentRedLedOn: false,
		});
		expect(two.sample).toBeNull();
		expect(two.pulseTarget).toBe('scan');
		expect(two.turnOffLedAfterMs).toBe(180);
		expect(two.lastI2CError).toBeNull();
		expect(two.neoPixel).toEqual({ r: 16, g: 214, b: 148 });
		expect(two.transactions.length).toBe(4);
		expect(two.serialEvents[0]?.text).toContain('0x5C (BH1750)');
		expect(two.serialEvents[0]?.text).toContain('0x76 (BME280)');

		// 1 device found (Cable #2 unplugged)
		const one = board.runCycle({
			config: { ...defaultConfig, mode: 'scan' },
			wiring: { ...defaultWiring, cable2Connected: false },
			env: defaultEnv,
			uptimeMs: 2000,
			nowMs: 1700000002000,
			currentRedLedOn: false,
		});
		expect(one.neoPixel).toEqual({ r: 247, g: 164, b: 29 });
		expect(one.lastI2CError).toContain('Only 1 sensor found (BH1750)');

		// 0 devices found (Cable #1 unplugged)
		const none = board.runCycle({
			config: { ...defaultConfig, mode: 'scan' },
			wiring: { ...defaultWiring, cable1Connected: false },
			env: defaultEnv,
			uptimeMs: 2800,
			nowMs: 1700000002800,
			currentRedLedOn: false,
		});
		expect(none.neoPixel).toEqual({ r: 244, g: 63, b: 94 });
		expect(none.lastI2CError).toContain('No I2C devices found');
		expect(none.serialEvents[0]?.text).toContain('NONE');
	});

	it('reads Chip ID 0x60 in raw register inspector mode and handles NACK gracefully', () => {
		const board = new VirtualI2CBoard();
		const ok = board.runCycle({
			config: { ...defaultConfig, mode: 'raw' },
			wiring: defaultWiring,
			env: defaultEnv,
			uptimeMs: 1000,
			nowMs: 1700000001000,
			currentRedLedOn: false,
		});
		expect(ok.serialEvents[0]?.level).toBe('info');
		expect(ok.serialEvents[0]?.text).toContain('ID=0x60');

		const nack = board.runCycle({
			config: { ...defaultConfig, mode: 'raw' },
			wiring: { ...defaultWiring, cable1Connected: false },
			env: defaultEnv,
			uptimeMs: 1800,
			nowMs: 1700000001800,
			currentRedLedOn: false,
		});
		expect(nack.serialEvents[0]?.level).toBe('warn');
		expect(nack.serialEvents[0]?.text).toContain('ID=NACK');
		expect(nack.serialEvents[0]?.text).toContain('-> ERR lx');
	});

	it('applies dynamicWave modulation, deterministic noise, and physical clamping in sampleEnvironment()', () => {
		const board = new VirtualI2CBoard();

		// Dynamic wave shifts values on successive calls
		const w1 = board.sampleEnvironment({ ...defaultEnv, dynamicWave: true, noiseEnabled: false });
		const w2 = board.sampleEnvironment({ ...defaultEnv, dynamicWave: true, noiseEnabled: false });
		expect(w1.tempC).not.toBe(defaultEnv.tempC);
		expect(w2.tempC).not.toBe(w1.tempC);

		// Deterministic noise (random = 1 -> +0.5 * amplitude, random = 0 -> -0.5 * amplitude)
		const hiNoise = board.sampleEnvironment(
			{ ...defaultEnv, dynamicWave: false, noiseEnabled: true },
			() => 1
		);
		const loNoise = board.sampleEnvironment(
			{ ...defaultEnv, dynamicWave: false, noiseEnabled: true },
			() => 0
		);
		expect(hiNoise.tempC).toBeCloseTo(defaultEnv.tempC + 0.07, 5);
		expect(loNoise.tempC).toBeCloseTo(defaultEnv.tempC - 0.07, 5);
		expect(hiNoise.humPct).toBeCloseTo(defaultEnv.humPct + 0.3, 5);
		expect(hiNoise.pressHpa).toBeCloseTo(defaultEnv.pressHpa + 0.06, 5);
		expect(hiNoise.lux).toBeGreaterThan(defaultEnv.lux);

		// Out-of-bounds values clamp cleanly to sensor operating limits
		const clampedLow = board.sampleEnvironment({
			tempC: -100,
			humPct: -20,
			pressHpa: 100,
			lux: -50,
			noiseEnabled: false,
			dynamicWave: false,
		});
		expect(clampedLow).toEqual({ tempC: -40, humPct: 0, pressHpa: 300, lux: 0 });

		const clampedHigh = board.sampleEnvironment({
			tempC: 200,
			humPct: 150,
			pressHpa: 2000,
			lux: 999999,
			noiseEnabled: false,
			dynamicWave: false,
		});
		expect(clampedHigh).toEqual({ tempC: 85, humPct: 100, pressHpa: 1100, lux: 65535 });
	});
});

describe('bundled dashboard rules', () => {
	it.each([
		[80, 27, '#10d694'],
		[0, 28, '#ff4444'],
		[79, 27, '#6c63ff'],
	] as const)('reports %s lux at %s °C as %s', (lux, tempC, color) => {
		const result = new VirtualI2CBoard().runCycle({
			config: defaultConfig, wiring: defaultWiring, env: { ...defaultEnv, lux, tempC },
			uptimeMs: 800, nowMs: 800, currentRedLedOn: true,
		});
		expect(JSON.parse(result.serialEvents.at(-1)!.text)).toEqual({
			t_ms: 800, temp_c: result.sample?.temp_c, hum_pct: result.sample?.hum_pct,
			press_hpa: result.sample?.press_hpa, lux: result.sample?.lux, led: false,
			neopixel: color, bh1750_ok: true, bme280_ok: true,
		});
	});

	it('keeps measuring light when the weather sensor is absent at boot', () => {
		const board = new VirtualI2CBoard();
		const cycle = (connected: boolean) => board.runCycle({
			config: defaultConfig, wiring: { ...defaultWiring, cable2Connected: connected },
			env: { ...defaultEnv, lux: 0 }, uptimeMs: 800, nowMs: 800, currentRedLedOn: false,
		});
		cycle(false);
		const partial = cycle(false);
		expect(partial.transactions.filter(t => t.address === 0x23).map(t => t.direction)).toEqual(['R']);
		expect(JSON.parse(partial.serialEvents.at(-1)!.text)).toMatchObject({
			temp_c: null, lux: 0, bh1750_ok: true, bme280_ok: false, neopixel: '#6c63ff',
		});
		expect(cycle(true).sample?.bme280_ok).toBe(true);
	});
});
