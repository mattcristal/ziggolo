import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inspectFirmware, parseFirmwareSource } from './firmwareParser';
import { FIRMWARE_EXAMPLES } from './presets';
import type { FirmwareMode } from './types';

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

	test('falls back to sleepWhileServicingUsb and sleep_ms when POLL_INTERVAL_MS is omitted', () => {
		const usbSleep = parseFirmwareSource('sleepWhileServicingUsb(1250);');
		expect(usbSleep.pollIntervalMs).toBe(1250);

		const plainSleep = parseFirmwareSource('time.sleep_ms(650);');
		expect(plainSleep.pollIntervalMs).toBe(650);
	});

	test('falls back safely on malformed values and clamps all numeric bounds', () => {
		const low = parseFirmwareSource(`
			const POLL_INTERVAL_MS = 10;
			const BH1750_ADDR = 0x01;
			const BME280_ADDR = 0x00;
			const TEMP_WARN_C = -99.5;
			const LUX_DARK_THRESHOLD = not_a_number;
		`);
		expect(low.pollIntervalMs).toBe(200);
		expect(low.bh1750Addr).toBe(0x08);
		expect(low.bme280Addr).toBe(0x08);
		expect(low.tempWarnC).toBe(-40);
		expect(low.luxDarkThreshold).toBe(80.0);

		const high = parseFirmwareSource(`
			const POLL_INTERVAL_MS = 99999;
			const BH1750_ADDR = 0xFF;
			const BME280_ADDR = 0xFE;
			const TEMP_WARN_C = 200;
			const LUX_DARK_THRESHOLD = 999999;
		`);
		expect(high.pollIntervalMs).toBe(5000);
		expect(high.bh1750Addr).toBe(0x77);
		expect(high.bme280Addr).toBe(0x77);
		expect(high.tempWarnC).toBe(85);
		expect(high.luxDarkThreshold).toBe(65535);
	});

	test('auto-detects all 4 preset example modes even when fallbackMode differs', () => {
		for (const ex of FIRMWARE_EXAMPLES) {
			const wrongFallback: FirmwareMode = ex.mode === 'dashboard' ? 'scan' : 'dashboard';
			const cfg = parseFirmwareSource(ex.code, wrongFallback);
			expect(cfg.mode).toBe(ex.mode);
		}
	});

	test('uses fallbackMode when source contains no recognizable mode markers', () => {
		expect(parseFirmwareSource('pub fn main() void {}', 'comfort').mode).toBe('comfort');
		expect(parseFirmwareSource('pub fn main() void {}', 'raw').mode).toBe('raw');
		expect(parseFirmwareSource('pub fn main() void {}').mode).toBe('dashboard');
	});
});

describe('editor diagnostics', () => {
	const original = FIRMWARE_EXAMPLES[0].code;
	test('declarations have exact source ranges even with indentation and misleading comments', () => {
		const source = '// TEMP_WARN_C = 42;\n' + original.replace('pub const TEMP_WARN_C', '    pub const TEMP_WARN_C');
		const checked = inspectFirmware(source);
		expect(checked.error).toBeUndefined();
		expect(checked.settings).toHaveLength(5);
		for (const { from, to, raw, name, line } of checked.settings) {
			expect(source.slice(from, to)).toBe(raw);
			expect(source.split('\n')[line - 1]).toContain('pub const ' + name);
		}
		expect(checked.config?.tempWarnC).toBe(28);
	});

	test('repairs invalid values, missing semicolons and instructions without discarding other edits', () => {
		const program = original.replace('28.0;', '32.5;');
		for (const [before, after] of [
			['800;', '50;'], ['800;', ';'], ['80.0;', '700'], ['>= TEMP', '> TEMP'],
			['pub const POLL_INTERVAL_MS: u32 = 800;', ''], ['while (true)', 'oops();\n    while (true)']
		]) {
			const source = program.replace(before, after);
			const issue = inspectFirmware(source).error!;
			expect(issue.line).toBe(source.slice(0, issue.from).split('\n').length);
			expect(issue.fix).toBeDefined();
			const repaired = source.slice(0, issue.from) + issue.fix + source.slice(issue.to);
			expect(inspectFirmware(repaired).config?.tempWarnC).toBe(32.5);
		}
	});

	test('repairs use the selected template and respect fixed comfort rules', () => {
		for (const example of FIRMWARE_EXAMPLES) {
			const source = example.code.replace('pub fn main()', 'pub fn renamed()');
			const issue = inspectFirmware(source, example.id).error!;
			expect(issue.action).toBe('Restore line');
			expect(source.slice(0, issue.from) + issue.fix + source.slice(issue.to)).toBe(example.code);
		}
		const error = inspectFirmware(FIRMWARE_EXAMPLES[2].code.replace('26.5;', '29;')).error!;
		expect(error.fix).toBe('26.5');
	});
});
