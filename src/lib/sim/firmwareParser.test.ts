import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseFirmwareSource } from './firmwareParser';
import { FIRMWARE_EXAMPLES } from './presets';

describe('parseFirmwareSource', () => {
	test('parses constants from firmware/src/main.zig', () => {
		const zig = readFileSync(resolve(process.cwd(), 'firmware/src/main.zig'), 'utf8');
		const cfg = parseFirmwareSource(zig);
		expect(cfg.mode).toBe('dashboard');
		expect(cfg.pollIntervalMs).toBe(800);
		expect(cfg.bh1750Addr).toBe(0x23);
		expect(cfg.bme280Addr).toBe(0x76);
		expect(cfg.tempWarnC).toBe(28.0);
		expect(cfg.luxDarkThreshold).toBe(80.0);
	});

	test('supports negative TEMP_WARN_C and custom alt I2C addresses', () => {
		const cfg = parseFirmwareSource(`
			const BH1750_ADDR: u7 = 0x5C;
			const BME280_ADDR: u7 = 0x77;
			const POLL_INTERVAL_MS: u32 = 450;
			const TEMP_WARN_C: f32 = -5.5;
			const LUX_DARK_THRESHOLD: f32 = 120.0;
		`);
		expect(cfg.bh1750Addr).toBe(0x5c);
		expect(cfg.bme280Addr).toBe(0x77);
		expect(cfg.pollIntervalMs).toBe(450);
		expect(cfg.tempWarnC).toBe(-5.5);
		expect(cfg.luxDarkThreshold).toBe(120.0);
	});

	test('falls back safely on malformed values and clamps poll interval', () => {
		const cfg = parseFirmwareSource(`
			const POLL_INTERVAL_MS = 10;
			const TEMP_WARN_C = not_a_number;
		`);
		expect(cfg.pollIntervalMs).toBe(200);
		expect(cfg.tempWarnC).toBe(28.0);
	});

	test('detects all 4 preset example modes accurately', () => {
		for (const ex of FIRMWARE_EXAMPLES) {
			const cfg = parseFirmwareSource(ex.code, ex.mode);
			expect(cfg.mode).toBe(ex.mode);
		}
	});
});
