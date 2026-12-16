import { BH1750Emulator } from './bh1750';
import { BME280Emulator } from './bme280';
import { computeWorkspaceComfort, formatHexBytes, rgbToHex } from './metrics';
import type {
	EnvironmentState,
	I2CTransaction,
	ParsedFirmwareConfig,
	RgbColor,
	SerialLine,
	TelemetrySample,
} from './types';

export interface BusWiringState {
	cable1Connected: boolean;
	cable2Connected: boolean;
	bh1750AddrHigh: boolean;
	bme280SdoHigh: boolean;
}

export interface SampledEnvironment {
	tempC: number;
	humPct: number;
	pressHpa: number;
	lux: number;
}

export type NewI2CTransaction = Omit<I2CTransaction, 'id' | 'bus'>;

export type LedDecision =
	| { rule: 'scan'; count: number }
	| { rule: 'comfort'; score: number; label: string }
	| { rule: 'missing' | 'heat' | 'dark' | 'default' };

export interface CycleRecording {
	/** Only actual engine polls carry source. Trials have no flashed program. */
	flashedCode?: string;
	config: ParsedFirmwareConfig;
	wiring: BusWiringState;
	lightOnly: boolean;
	result: VirtualCycleResult;
}

export interface VirtualCycleResult {
	sampled: SampledEnvironment;
	decision: LedDecision;
	transactions: NewI2CTransaction[];
	pulseTarget: 'none' | 'bh1750' | 'bme280' | 'scan';
	lastI2CError: string | null;
	redLedOn: boolean;
	turnOffLedAfterMs?: number;
	neoPixel: RgbColor;
	sample: TelemetrySample | null;
	serialEvents: { level: SerialLine['level']; text: string }[];
}

export class VirtualI2CBoard {
	private bh1750 = new BH1750Emulator();
	private bme280 = new BME280Emulator();
	private initializedSensors = false;
	private wavePhase = 0;

	public resetAll(): void {
		this.bh1750.reset();
		this.bme280.reset();
		this.initializedSensors = false;
	}

	public onCable1Disconnected(): void {
		this.bh1750.reset();
		this.bme280.reset();
		this.initializedSensors = false;
	}

	public onCable2Disconnected(): void {
		this.bme280.reset();
	}

	public static getBH1750Address(wiring: Pick<BusWiringState, 'bh1750AddrHigh'>): number {
		return wiring.bh1750AddrHigh ? 0x5c : 0x23;
	}

	public static getBME280Address(wiring: Pick<BusWiringState, 'bme280SdoHigh'>): number {
		return wiring.bme280SdoHigh ? 0x77 : 0x76;
	}

	public static isBH1750Powered(wiring: Pick<BusWiringState, 'cable1Connected'>): boolean {
		return wiring.cable1Connected;
	}

	public static isBME280Powered(
		wiring: Pick<BusWiringState, 'cable1Connected' | 'cable2Connected'>
	): boolean {
		return wiring.cable1Connected && wiring.cable2Connected;
	}

	public sampleEnvironment(
		env: EnvironmentState,
		random: () => number = Math.random
	): SampledEnvironment {
		let { tempC, humPct, pressHpa, lux } = env;

		if (env.dynamicWave) {
			this.wavePhase += 0.28;
			tempC += Math.sin(this.wavePhase * 0.7) * 2.4;
			humPct += Math.cos(this.wavePhase * 0.5) * 6.5;
			pressHpa += Math.sin(this.wavePhase * 0.25) * 1.8;
			lux += Math.sin(this.wavePhase * 1.1) * Math.max(40, lux * 0.25);
		}

		if (env.noiseEnabled) {
			tempC += (random() - 0.5) * 0.14;
			humPct += (random() - 0.5) * 0.6;
			pressHpa += (random() - 0.5) * 0.12;
			lux += (random() - 0.5) * Math.max(1.2, lux * 0.015);
		}

		return {
			tempC: Math.max(-40, Math.min(85, tempC)),
			humPct: Math.max(0, Math.min(100, humPct)),
			pressHpa: Math.max(300, Math.min(1100, pressHpa)),
			lux: Math.max(0, Math.min(65535, lux)),
		};
	}

	public runCycle(params: {
		config: ParsedFirmwareConfig;
		wiring: BusWiringState;
		env: EnvironmentState;
		uptimeMs: number;
		nowMs: number;
		currentRedLedOn: boolean;
		lightOnly?: boolean;
		random?: () => number;
	}): VirtualCycleResult {
		const { config, wiring, env, uptimeMs, nowMs, currentRedLedOn, lightOnly, random } = params;
		const mode = lightOnly ? 'dashboard' : config.mode;
		this.syncAddresses(wiring);

		const sampled = this.sampleEnvironment(env, random);
		const transactions: NewI2CTransaction[] = [];
		const serialEvents: { level: SerialLine['level']; text: string }[] = [];
		let pulseTarget: VirtualCycleResult['pulseTarget'] = 'none';

		const bhPowered = VirtualI2CBoard.isBH1750Powered(wiring);
		const bmePowered = VirtualI2CBoard.isBME280Powered(wiring);
		const bhAddr = VirtualI2CBoard.getBH1750Address(wiring);
		const bmeAddr = VirtualI2CBoard.getBME280Address(wiring);

		const deviceNameForAddr = (addr: number): string => {
			if (addr === bhAddr) return 'BH1750';
			if (addr === bmeAddr) return 'BME280';
			return 'Unknown';
		};

		const i2cWrite = (addr: number, bytes: number[], note: string): boolean => {
			let ack = false;
			if (bhPowered && addr === this.bh1750.address) {
				ack = this.bh1750.write(bytes);
				pulseTarget = 'bh1750';
			} else if (bmePowered && addr === this.bme280.address) {
				ack = this.bme280.write(bytes);
				pulseTarget = 'bme280';
			}
			transactions.push({
				timestampMs: uptimeMs,
				address: addr,
				deviceName: deviceNameForAddr(addr),
				direction: 'W',
				txBytes: bytes,
				rxBytes: [],
				ack,
				note,
			});
			return ack;
		};

		const i2cRead = (addr: number, length: number, note: string): number[] | null => {
			let rx: number[] | null = null;
			if (bhPowered && addr === this.bh1750.address) {
				rx = this.bh1750.read(length, sampled.lux);
				pulseTarget = 'bh1750';
			} else if (bmePowered && addr === this.bme280.address) {
				rx = this.bme280.read(length, sampled);
				pulseTarget = 'bme280';
			}
			transactions.push({
				timestampMs: uptimeMs,
				address: addr,
				deviceName: deviceNameForAddr(addr),
				direction: 'R',
				txBytes: [],
				rxBytes: rx ?? [],
				ack: rx !== null,
				note,
			});
			return rx;
		};

		const i2cWriteThenRead = (
			addr: number,
			txBytes: number[],
			rxLen: number,
			note: string
		): number[] | null => {
			let rx: number[] | null = null;
			if (bhPowered && addr === this.bh1750.address) {
				this.bh1750.write(txBytes);
				rx = this.bh1750.read(rxLen, sampled.lux);
				pulseTarget = 'bh1750';
			} else if (bmePowered && addr === this.bme280.address) {
				this.bme280.write(txBytes);
				rx = this.bme280.read(rxLen, sampled);
				pulseTarget = 'bme280';
			}
			transactions.push({
				timestampMs: uptimeMs,
				address: addr,
				deviceName: deviceNameForAddr(addr),
				direction: 'W+R',
				txBytes,
				rxBytes: rx ?? [],
				ack: rx !== null,
				note,
			});
			return rx;
		};

		if (mode === 'scan') {
			const found: { addr: number; name: string }[] = [];
			const probeAddrs = [0x23, 0x5c, 0x76, 0x77];

			for (const addr of probeAddrs) {
				const rx = i2cRead(addr, 1, `I2C Scan Probe 0x${addr.toString(16).toUpperCase()}`);
				if (rx !== null) {
					found.push({ addr, name: deviceNameForAddr(addr) });
				}
			}

			let neoPixel: RgbColor;
			let lastI2CError: string | null = null;

			if (found.length >= 2) {
				neoPixel = { r: 16, g: 214, b: 148 };
			} else if (found.length === 1) {
				neoPixel = { r: 247, g: 164, b: 29 };
				lastI2CError = `Only 1 sensor found (${found[0].name})`;
			} else {
				neoPixel = { r: 244, g: 63, b: 94 };
				lastI2CError = 'No I2C devices found on STEMMA QT bus!';
			}

			const summary =
				found.length > 0
					? found.map((f) => `0x${f.addr.toString(16).toUpperCase()} (${f.name})`).join(', ')
					: 'NONE (check STEMMA QT cables)';
			serialEvents.push({
				level: 'info',
				text: `[I2C1 Scan 0x08..0x77] Found ${found.length} device(s): ${summary}`,
			});

			return {
				transactions,
				sampled,
				decision: { rule: 'scan', count: found.length },
				pulseTarget: 'scan',
				lastI2CError,
				redLedOn: true,
				turnOffLedAfterMs: 180,
				neoPixel,
				sample: null,
				serialEvents,
			};
		}

		// Standard sensor polling modes: dashboard | comfort | raw
		let redLedOn = !currentRedLedOn;

		// Ensure sensor initialization
		let bhOkInit = true;
		let bmeOkInit = true;
		if (!this.initializedSensors || !this.bh1750.poweredOn) {
			const a1 = i2cWrite(config.bh1750Addr, [0x01], 'BH1750 Power On');
			const a2 = a1 && i2cWrite(config.bh1750Addr, [0x10], 'BH1750 Cont H-Res (1 lx)');
			bhOkInit = a2;
		}
		if (!this.initializedSensors || this.bme280.ctrlMeas === 0x00) {
			const b0 = i2cWrite(config.bme280Addr, [0xf5, 0x20], 'BME280 config (sleep mode)');
			const b1 = b0 && i2cWrite(config.bme280Addr, [0xf2, 0x01], 'BME280 ctrl_hum = 1x');
			const b2 = b1 && i2cWrite(config.bme280Addr, [0xf4, 0x27], 'BME280 ctrl_meas = Normal');
			bmeOkInit = b2;
		}
		if (bhOkInit && bmeOkInit) {
			this.initializedSensors = true;
		}

		let chipIdHex = 'NACK';
		if (mode === 'raw') {
			const idBytes = i2cWriteThenRead(
				config.bme280Addr,
				[0xd0],
				1,
				'BME280 Chip ID (0xD0)'
			);
			if (idBytes) {
				chipIdHex = '0x' + idBytes[0].toString(16).toUpperCase().padStart(2, '0');
			}
		}

		const lightBytes = i2cRead(config.bh1750Addr, 2, 'BH1750 Read Lux (2B)');
		const lux = lightBytes ? BH1750Emulator.rawToLux(lightBytes[0], lightBytes[1]) : null;

		const bmeBytes = i2cWriteThenRead(
			config.bme280Addr,
			[0xf7],
			8,
			'BME280 Burst Read 0xF7..0xFE (8B)'
		);
		const bme = bmeBytes ? BME280Emulator.decodeBurst(bmeBytes) : null;

		let lastI2CError: string | null = null;
		if (!lightBytes && !bmeBytes) {
			lastI2CError = `I2C1 NACK at 0x${config.bh1750Addr.toString(16)} & 0x${config.bme280Addr.toString(16)} — check STEMMA QT cables`;
		} else if (!lightBytes) {
			lastI2CError = `I2C1 NACK at 0x${config.bh1750Addr.toString(16)} (BH1750) — check cable or ADDR jumper`;
		} else if (!bmeBytes) {
			lastI2CError = `I2C1 NACK at 0x${config.bme280Addr.toString(16)} (BME280) — check Cable #2 or SDO jumper`;
		}

		let neoPixel: RgbColor;
		let decision: LedDecision;
		const comfort = mode === 'comfort' ? computeWorkspaceComfort(bme?.tempC ?? null, bme?.humPct ?? null, lux) : null;
		if ((!lightBytes && !bmeBytes) || (mode === 'comfort' && !comfort)) {
			decision = { rule: 'missing' };
			neoPixel = { r: 244, g: 63, b: 94 };
		} else if (comfort) {
			decision = { rule: 'comfort', score: comfort.score, label: comfort.label };
			neoPixel = comfort.rgb;
			if (comfort.score < 60) {
				redLedOn = true;
			}
		} else if (!lightOnly && bme && bme.tempC >= config.tempWarnC) {
			decision = { rule: 'heat' };
			neoPixel = { r: 255, g: 68, b: 68 };
		} else if (lux !== null && lux < config.luxDarkThreshold) {
			decision = { rule: 'dark' };
			neoPixel = { r: 108, g: 99, b: 255 };
		} else {
			decision = { rule: 'default' };
			neoPixel = { r: 16, g: 214, b: 148 };
		}

		const neoHex = rgbToHex(neoPixel.r, neoPixel.g, neoPixel.b);
		const sample: TelemetrySample = {
			t_ms: uptimeMs,
			timestamp: nowMs,
			temp_c: bme?.tempC ?? null,
			hum_pct: bme?.humPct ?? null,
			press_hpa: bme?.pressHpa ?? null,
			lux,
			led: redLedOn,
			neopixel: neoHex,
			source: 'virtual',
			bh1750_ok: lightBytes !== null,
			bme280_ok: bmeBytes !== null,
		};

		if (mode === 'raw') {
			serialEvents.push({
				level: bmeBytes && lightBytes ? 'info' : 'warn',
				text: `BME280[0x${config.bme280Addr.toString(16)}] ID=${chipIdHex} RAW=[${formatHexBytes(bmeBytes ?? [])}] | BH1750[0x${config.bh1750Addr.toString(16)}] RAW=[${formatHexBytes(lightBytes ?? [])}] -> ${lux ?? 'ERR'} lx`,
			});
		} else if (mode === 'comfort') {
			serialEvents.push({
				level: 'json',
				text: JSON.stringify({
					t_ms: sample.t_ms,
					temp_c: sample.temp_c,
					hum_pct: sample.hum_pct,
					press_hpa: sample.press_hpa,
					lux: sample.lux,
					comfort: comfort?.score ?? null,
					status: comfort?.label ?? 'Missing readings',
					neopixel: neoHex,
				}),
			});
		} else {
			if (lastI2CError) {
				serialEvents.push({ level: 'error', text: `[I2C1] ${lastI2CError}` });
			}
			serialEvents.push({
				level: 'json',
				text: JSON.stringify({
					t_ms: sample.t_ms,
					temp_c: sample.temp_c,
					hum_pct: sample.hum_pct,
					press_hpa: sample.press_hpa,
					lux: sample.lux,
					led: sample.led,
					bh1750_ok: sample.bh1750_ok,
					bme280_ok: sample.bme280_ok,
					neopixel: neoHex,
				}),
			});
		}

		return {
			sampled,
			decision,
			transactions,
			pulseTarget,
			lastI2CError,
			redLedOn,
			neoPixel,
			sample,
			serialEvents,
		};
	}

	private syncAddresses(wiring: BusWiringState): void {
		this.bh1750.address = VirtualI2CBoard.getBH1750Address(wiring);
		this.bme280.address = VirtualI2CBoard.getBME280Address(wiring);
	}
}
