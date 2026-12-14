import { describe, expect, it } from 'bun:test';
import { executeVirtualCommand, type VirtualCliHost } from './serialCommands';
import type { EnvironmentPreset, SerialLine, TelemetrySample } from './types';

function createMockHost(latest: TelemetrySample | null = null) {
	const logs: { level: SerialLine['level']; text: string }[] = [];
	let cleared = false;
	let resetCount = 0;
	let selectedExample: string | null = null;
	let appliedPreset: EnvironmentPreset | null = null;
	let redLed: boolean | null = null;

	const host: VirtualCliHost = {
		appendSerial: (level, text) => logs.push({ level, text }),
		clearSerial: () => {
			cleared = true;
		},
		pressReset: () => {
			resetCount += 1;
		},
		selectExample: (id) => {
			selectedExample = id;
		},
		applyPreset: (preset) => {
			appliedPreset = preset;
		},
		setRedLed: (on) => {
			redLed = on;
		},
		getStatus: () => ({
			firmwareStatus: 'running',
			bh1750Address: 0x23,
			bh1750Powered: true,
			bme280Address: 0x76,
			bme280Powered: false,
			latest,
		}),
	};

	return {
		host,
		get logs() {
			return logs;
		},
		get cleared() {
			return cleared;
		},
		get resetCount() {
			return resetCount;
		},
		get selectedExample() {
			return selectedExample;
		},
		get appliedPreset() {
			return appliedPreset;
		},
		get redLed() {
			return redLed;
		},
	};
}

describe('executeVirtualCommand', () => {
	it('ignores empty or whitespace-only commands', () => {
		const m = createMockHost();
		executeVirtualCommand('', m.host);
		executeVirtualCommand('   \t\n ', m.host);
		expect(m.logs).toEqual([]);
		expect(m.cleared).toBe(false);
	});

	it('handles help, status, led, scan, reset, and clear (case-insensitive)', () => {
		const m = createMockHost();

		executeVirtualCommand('  HELP  ', m.host);
		expect(m.logs.at(-1)?.level).toBe('sys');
		expect(m.logs.at(-1)?.text).toContain('Commands:');

		executeVirtualCommand('status', m.host);
		expect(m.logs.at(-1)?.text).toContain('BH1750(0x23)=PWR');
		expect(m.logs.at(-1)?.text).toContain('BME280(0x76)=OFF');
		expect(m.logs.at(-1)?.text).toContain('Latest=none');

		// Bare `led` defaults to ON
		executeVirtualCommand('LED', m.host);
		expect(m.redLed).toBe(true);
		expect(m.logs.at(-1)?.text).toContain('HIGH');

		executeVirtualCommand('led   OFF', m.host);
		expect(m.redLed).toBe(false);
		expect(m.logs.at(-1)?.text).toContain('LOW');

		executeVirtualCommand('led on', m.host);
		expect(m.redLed).toBe(true);

		executeVirtualCommand('scan', m.host);
		expect(m.selectedExample).toBe('i2c_bus_scan');

		executeVirtualCommand('reset', m.host);
		expect(m.resetCount).toBe(1);

		executeVirtualCommand('clear', m.host);
		expect(m.cleared).toBe(true);
	});

	it('formats populated and partial-null latest telemetry in status output', () => {
		const populated = createMockHost({
			t_ms: 1000,
			timestamp: 1700000000000,
			temp_c: 23.4,
			hum_pct: 46,
			press_hpa: 1015.2,
			lux: 640,
			led: true,
			neopixel: '#10d694',
			source: 'virtual',
			bh1750_ok: true,
			bme280_ok: true,
		});
		executeVirtualCommand('status', populated.host);
		expect(populated.logs.at(-1)?.text).toContain('Latest=23.4°C 46% 1015.2hPa 640lx');

		const partialNull = createMockHost({
			t_ms: 2000,
			timestamp: 1700000001000,
			temp_c: null,
			hum_pct: null,
			press_hpa: null,
			lux: 420,
			led: false,
			neopixel: '#10d694',
			source: 'virtual',
			bh1750_ok: true,
			bme280_ok: false,
		});
		executeVirtualCommand('status', partialNull.host);
		expect(partialNull.logs.at(-1)?.text).toContain('Latest=?°C ?% ?hPa 420lx');
	});

	it('applies presets by id or label, supports custom presets, and warns on missing/unknown presets or commands', () => {
		const m = createMockHost();

		// Match by id
		executeVirtualCommand('preset storm', m.host);
		expect(m.appliedPreset?.id).toBe('storm-front');

		// Match by label ("Cold Lab" has id "server-room")
		executeVirtualCommand('preset cold', m.host);
		expect(m.appliedPreset?.id).toBe('server-room');

		// Missing argument to preset
		executeVirtualCommand('preset', m.host);
		expect(m.logs.at(-1)?.level).toBe('warn');
		expect(m.logs.at(-1)?.text).toContain('Unknown preset ""');

		// Unknown preset name
		executeVirtualCommand('preset volcano', m.host);
		expect(m.logs.at(-1)?.level).toBe('warn');
		expect(m.logs.at(-1)?.text).toContain('Unknown preset "volcano"');

		// Custom preset list override
		const customPreset: EnvironmentPreset = {
			id: 'mars-hab',
			label: 'Mars Habitat',
			icon: '🔴',
			description: 'Low pressure test dome',
			tempC: 19,
			humPct: 35,
			pressHpa: 700,
			lux: 500,
		};
		executeVirtualCommand('preset mars', m.host, [customPreset]);
		expect(m.appliedPreset).toEqual(customPreset);

		executeVirtualCommand('foobar', m.host);
		expect(m.logs.at(-1)?.level).toBe('warn');
		expect(m.logs.at(-1)?.text).toContain('Unknown command');
	});
});
