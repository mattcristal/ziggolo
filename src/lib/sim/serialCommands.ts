import { ENVIRONMENT_PRESETS } from './presets';
import type { EnvironmentPreset, SerialLine, TelemetrySample } from './types';

export interface VirtualCliStatus {
	firmwareStatus: string;
	bh1750Address: number;
	bh1750Powered: boolean;
	bme280Address: number;
	bme280Powered: boolean;
	latest: TelemetrySample | null;
}

export interface VirtualCliHost {
	appendSerial(level: SerialLine['level'], text: string): void;
	clearSerial(): void;
	pressReset(): void;
	selectExample(id: string): void;
	applyPreset(preset: EnvironmentPreset): void;
	setRedLed(on: boolean): void;
	getStatus(): VirtualCliStatus;
}

export function executeVirtualCommand(
	rawInput: string,
	host: VirtualCliHost,
	presets: EnvironmentPreset[] = ENVIRONMENT_PRESETS
): void {
	const raw = rawInput.trim();
	if (!raw) return;

	const parts = raw.toLowerCase().split(/\s+/);
	const cmd = parts[0];

	if (cmd === 'clear') {
		host.clearSerial();
		return;
	}

	if (cmd === 'help') {
		host.appendSerial(
			'sys',
			'Commands: help | status | scan | reset | clear | preset <sunny|night|steam|storm|cold|sun> | led <on|off>'
		);
	} else if (cmd === 'reset') {
		host.pressReset();
	} else if (cmd === 'scan') {
		host.selectExample('i2c_bus_scan');
	} else if (cmd === 'status') {
		const s = host.getStatus();
		const l = s.latest;
		host.appendSerial(
			'info',
			`RP2350=${s.firmwareStatus} | BH1750(0x${s.bh1750Address.toString(16)})=${s.bh1750Powered ? 'PWR' : 'OFF'} | BME280(0x${s.bme280Address.toString(16)})=${s.bme280Powered ? 'PWR' : 'OFF'} | Latest=${l ? `${l.temp_c ?? '?'}°C ${l.hum_pct ?? '?'}% ${l.press_hpa ?? '?'}hPa ${l.lux ?? '?'}lx` : 'none'}`
		);
	} else if (cmd === 'led') {
		const on = parts[1] !== 'off';
		host.setRedLed(on);
		host.appendSerial('info', `GPIO 7 Red LED set to ${on ? 'HIGH' : 'LOW'}`);
	} else if (cmd === 'preset') {
		const q = parts[1] ?? '';
		const found =
			q.length > 0
				? presets.find((p) => p.id.includes(q) || p.label.toLowerCase().includes(q))
				: undefined;
		if (found) {
			host.applyPreset(found);
		} else {
			host.appendSerial(
				'warn',
				`Unknown preset "${q}". Try: sunny, night, steam, storm, cold, sun`
			);
		}
	} else {
		host.appendSerial('warn', `Unknown command "${raw}". Type "help" for available commands.`);
	}
}
