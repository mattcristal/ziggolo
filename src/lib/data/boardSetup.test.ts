import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { blinkFile, boardReadings, firmwareFile, lightAddresses, weatherAddresses } from './boardSetup';
import type { TelemetrySample } from '$lib/sim/types';

const sample: TelemetrySample = {
	source: 'serial', t_ms: 800, timestamp: 1000, bh1750_ok: true, bme280_ok: true,
	lux: 0, temp_c: 0, press_hpa: 1010, hum_pct: 50, led: true, neopixel: '#6c63ff'
};

test('setup never confirms simulated, absent or stale measurements', () => {
	expect(boardReadings(null, 1000)).toBeNull();
	expect(boardReadings({ ...sample, source: 'virtual' }, 1000)).toBeNull();
	expect(boardReadings(sample, 6100)).toEqual({ stale: true, light: null, weather: null });
});

test('each sensor can report independently and zero is a reading', () => {
	expect(boardReadings({ ...sample, bh1750_ok: false }, 1100)).toEqual({ stale: false, light: null, weather: 0 });
	expect(boardReadings({ ...sample, bme280_ok: false }, 1100)).toEqual({ stale: false, light: 0, weather: null });
});

test('the firmware archive contains exactly the downloads offered by board setup', () => {
	const directory = new URL('../../../public/firmware/', import.meta.url);
	const downloads = readdirSync(directory).filter(name => name.endsWith('.uf2'));
	const monitors = lightAddresses.flatMap(light => weatherAddresses.map(weather => firmwareFile(light, weather)));
	expect(downloads.sort()).toEqual([blinkFile, ...monitors].sort());
});

test('every selectable address pair has a distinct, complete UF2 download', () => {
	const files = new Set<string>();
	for (const light of lightAddresses) {
		for (const weather of weatherAddresses) {
			const name = firmwareFile(light, weather);
			const bytes = readFileSync(new URL('../../../public/firmware/' + name, import.meta.url));
			files.add(bytes.toString('base64'));
			expect(bytes.length).toBeGreaterThan(0);
			expect(bytes.length % 512).toBe(0);
			for (let i = 0; i < bytes.length; i += 512) {
				expect(bytes.readUInt32LE(i)).toBe(0x0a324655);
				expect(bytes.readUInt32LE(i + 508)).toBe(0x0ab16f30);
			}
		}
	}
	expect(files.size).toBe(4);
});

test('the board-only download is a separate UF2 with Blink serial output', () => {
	const bytes = readFileSync(new URL('../../../public/firmware/' + blinkFile, import.meta.url));
	expect(bytes.readUInt32LE(0)).toBe(0x0a324655);
	expect(bytes.readUInt32LE(bytes.length - 4)).toBe(0x0ab16f30);
	expect(bytes.includes('"program":"blink"')).toBeTrue();
});
