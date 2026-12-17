import { EditorDrafts, editorStorage } from '../stores/editorDrafts.svelte';
import { inspectFirmware, parseFirmwareSource } from './firmwareParser';
import { hexToRgb } from './metrics';
import { FIRMWARE_EXAMPLES, OFFICE_LUX } from './presets';
import { executeVirtualCommand } from './serialCommands';
import { WebSerialTransport } from './serialTransport';
import { VirtualI2CBoard, type CycleRecording, type BusWiringState } from './virtualBus';
import type {
	EnvironmentPreset,
	EnvironmentState,
	I2CTransaction,
	LightExperimentReading,
	ParsedFirmwareConfig,
	RgbColor,
	SerialLine,
	TelemetrySample,
} from './types';

const MAX_HISTORY = 120;
const MAX_I2C_LOG = 80;
const MAX_SERIAL_LINES = 180;

interface ModeReadings {
	latest: TelemetrySample | null;
	history: TelemetrySample[];
	serialLines: SerialLine[];
	message?: string;
}

function emptyReadings(): ModeReadings {
	return { latest: null, history: [], serialLines: [] };
}

function tryParseJsonEntries(text: string): [string, unknown][] | null {
	if (!text.startsWith('{') || !text.endsWith('}')) return null;
	try {
		const obj: unknown = JSON.parse(text);
		if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
			return Object.entries(obj as Record<string, unknown>);
		}
	} catch {
		return null;
	}
	return null;
}

export class ZiggoloEngine {
	// Physical simulated environment
	public env = $state<EnvironmentState>({
		tempC: 23.4,
		humPct: 46.0,
		pressHpa: 1015.2,
		lux: OFFICE_LUX,
		noiseEnabled: true,
		dynamicWave: false,
	});

	// Hardware wiring & jumper state
	public cable1Connected = $state(true); // Feather RP2350 STEMMA QT -> BH1750
	public cable2Connected = $state(true); // BH1750 STEMMA QT -> BME280
	public bh1750AddrHigh = $state(false); // false = 0x23, true = 0x5C
	public bme280SdoHigh = $state(false); // false = 0x76, true = 0x77

	// Onboard Feather RP2350 state
	public running = $state(true);
	public bootloaderMode = $state(false);
	public bootselPressed = $state(false);
	public resetSeq = $state(0);
	public redLedOn = $state(false);
	public neoPixel = $state<RgbColor>({ r: 16, g: 214, b: 148 });
	public usbConnected = $state(true);
	public lastI2CPulseAt = $state(0);
	public lastI2CPulseTarget = $state<'none' | 'bh1750' | 'bme280' | 'scan'>('none');
	public lastI2CError = $state<string | null>(null);
	public firmwareStatus = $state<'running' | 'paused' | 'flashing' | 'bootloader' | 'unpowered'>('running');

	// Data source: Virtual RP2350 or Real Hardware via Web Serial API
	public sourceMode = $state<'virtual' | 'serial'>('virtual');
	public readonly serialSupported = WebSerialTransport.isSupported();
	public serialConnecting = $state(false);
	public serialDisconnecting = $state(false);
	public serialError = $state<string | null>(null);
	public serialConnectionLost = $state(false);

	// MicroZig Firmware editor state
	public activeExampleId = $state(FIRMWARE_EXAMPLES[0].id);
	public readonly drafts: EditorDrafts;
	public get code() { return this.drafts.code; }
	public set code(value: string) { this.drafts.code = value; }
	public flashedCode = $state(FIRMWARE_EXAMPLES[0].code);
	public parsedConfig = $state<ParsedFirmwareConfig>({
		mode: 'dashboard',
		pollIntervalMs: 800,
		bh1750Addr: 0x23,
		bme280Addr: 0x76,
		tempWarnC: 28.0,
		luxDarkThreshold: 80.0,
	});

	// Live telemetry, I2C bus frames, and serial console
	private virtualReadings = $state(emptyReadings());
	private serialReadings = $state(emptyReadings());
	public i2cLog = $state<I2CTransaction[]>([]);

	// Pure headless virtual I2C board (BH1750 + BME280 + bus protocol)
	private board = new VirtualI2CBoard();
	private recording = $state.raw<CycleRecording | null>(null);

	public get latestCycle(): CycleRecording | null {
		const cycle = this.recording;
		if (!cycle || this.serialConnected || this.firmwareStatus !== 'running') return null;
		// A cable or jumper can change between polls. Wait for the next matching cycle.
		const wiring = this.wiring;
		for (const key of Object.keys(wiring) as (keyof BusWiringState)[]) {
			if (wiring[key] !== cycle.wiring[key]) return null;
		}
		return cycle;
	}

	private bootTimeMs = Date.now();
	private learningActive = false;
	private tickTimer: ReturnType<typeof setInterval> | null = null;
	private flashTimer: ReturnType<typeof setTimeout> | null = null;
	private scanLedTimer: ReturnType<typeof setTimeout> | null = null;
	private i2cSeq = 1;
	private serialSeq = 1;
	private booted = false;
	private destroyed = false;
	private lightExperimentActive = false;
	private lastLightExperimentReading = $state.raw<LightExperimentReading | null>(null);
	private broadcastChannel: BroadcastChannel | null = null;
	private serialTransport = new WebSerialTransport();
	private serialConnectedAt = 0;
	private blinkSession = $state(false);

	public get blinkConnected(): boolean {
		return this.serialConnected && this.blinkSession;
	}

	public get serialConnected(): boolean {
		return this.sourceMode === 'serial';
	}

	private get readings(): ModeReadings {
		return this.serialConnected ? this.serialReadings : this.virtualReadings;
	}

	public get latest(): TelemetrySample | null {
		return this.readings.latest;
	}

	public get latestBoardMessage(): string | null {
		return this.readings.message ?? null;
	}

	public get history(): TelemetrySample[] {
		return this.readings.history;
	}

	public get serialLines(): SerialLine[] {
		return this.readings.serialLines;
	}

	constructor(private readonly isolated = false) {
		this.drafts = new EditorDrafts(isolated ? undefined : editorStorage());
		if (!isolated) this.registerWindowApi();
	}

	private registerWindowApi(): void {
		if (typeof window !== 'undefined') {
			(window as unknown as Record<string, unknown>).__ziggolo = {
				getLatest: () => this.latest,
				getHistory: () => this.history,
				setEnvironment: (partial: Partial<EnvironmentState>) => {
					this.env = { ...this.env, ...partial };
				},
				reset: () => this.pressReset(),
			};
		}
	}

	public start(): void {
		this.destroyed = false;
		if (!this.isolated && !this.broadcastChannel && typeof BroadcastChannel !== 'undefined') {
			this.broadcastChannel = new BroadcastChannel('ziggolo-telemetry');
		}
		if (!this.usbConnected || this.serialConnected) {
			return;
		}
		if (!this.booted) {
			this.booted = true;
			this.bootVirtualBoard();
		} else if (this.sourceMode === 'virtual' && this.running && !this.bootloaderMode) {
			this.startLoop();
		}
	}

	public enterGuidedInitialState(): void {
		if (this.serialConnected) return;
		this.stopLoop();
		this.clearPendingTimers();
		this.lastLightExperimentReading = null;
		this.usbConnected = false;
		this.cable1Connected = false;
		this.cable2Connected = false;
		this.running = false;
		this.bootloaderMode = false;
		this.bootselPressed = false;
		this.firmwareStatus = 'unpowered';
		this.redLedOn = false;
		this.neoPixel = { r: 0, g: 0, b: 0 };
		this.lastI2CError = null;
		this.lastI2CPulseAt = 0;
		this.lastI2CPulseTarget = 'none';
		this.virtualReadings = emptyReadings();
		this.i2cLog = [];
		this.booted = false;
		this.board.resetAll();
	}

	public get lightExperimentReading(): LightExperimentReading | null {
		const reading = this.lastLightExperimentReading;
		if (
			reading?.roomLux !== this.env.lux ||
			reading.thresholdLux !== this.parsedConfig.luxDarkThreshold ||
			this.sourceMode !== 'virtual' ||
			this.firmwareStatus !== 'running' ||
			!this.bh1750Powered ||
			this.bh1750Address !== this.parsedConfig.bh1750Addr
		) {
			return null;
		}
		return reading;
	}

	public beginLightExperiment(): void {
		if (this.lightExperimentActive) return;
		this.lightExperimentActive = true;
		this.runVirtualCycle();
	}

	public refreshLightExperiment(): void {
		if (this.lightExperimentActive && !this.lightExperimentReading) this.runVirtualCycle();
	}

	public endLightExperiment(): void {
		if (!this.lightExperimentActive) return;
		this.lightExperimentActive = false;
		this.lastLightExperimentReading = null;
		this.runVirtualCycle();
	}

	public powerAndConnectAll(): void {
		if (this.serialConnected) return;
		const needsPowerOn = !this.usbConnected;
		if (!this.cable1Connected) {
			this.cable1Connected = true;
		}
		if (!this.cable2Connected) {
			this.cable2Connected = true;
		}
		if (needsPowerOn) {
			this.usbConnected = true;
			this.booted = true;
			this.appendSerial(
				'sys',
				'USB-C 5V power & STEMMA QT cables connected — powering on full Ziggolo rig.'
			);
			this.bootVirtualBoard();
		} else if (!this.running && !this.bootloaderMode) {
			this.toggleRunPause();
		}
	}

	public toggleUsbPower(): void {
		if (this.usbConnected) {
			this.powerOff();
		} else {
			this.powerOn();
		}
	}

	public powerOn(): void {
		if (this.usbConnected || this.serialConnected) return;
		this.usbConnected = true;
		this.booted = true;
		this.appendSerial('sys', 'USB-C 5V power plugged into Adafruit Feather RP2350.');
		this.bootVirtualBoard();
	}

	public powerOff(): void {
		if (!this.usbConnected || this.serialConnected) return;
		this.stopLoop();
		this.clearPendingTimers();
		this.usbConnected = false;
		this.running = false;
		this.bootloaderMode = false;
		this.bootselPressed = false;
		this.firmwareStatus = 'unpowered';
		this.redLedOn = false;
		this.neoPixel = { r: 0, g: 0, b: 0 };
		this.lastI2CError = null;
		this.lastI2CPulseTarget = 'none';
		this.board.resetAll();
		this.appendSerial(
			'warn',
			'USB-C power unplugged — Feather RP2350 and STEMMA QT sensors powered off.'
		);
	}

	private get wiring(): BusWiringState {
		return {
			cable1Connected: this.cable1Connected,
			cable2Connected: this.cable2Connected,
			bh1750AddrHigh: this.bh1750AddrHigh,
			bme280SdoHigh: this.bme280SdoHigh,
		};
	}

	public get bh1750Address(): number {
		return VirtualI2CBoard.getBH1750Address(this);
	}

	public get bme280Address(): number {
		return VirtualI2CBoard.getBME280Address(this);
	}

	public get bh1750Powered(): boolean {
		return this.usbConnected && VirtualI2CBoard.isBH1750Powered(this);
	}

	public get bme280Powered(): boolean {
		return this.usbConnected && VirtualI2CBoard.isBME280Powered(this);
	}

	public get hasUnflashedChanges(): boolean {
		return this.code !== this.flashedCode;
	}

	public get draftConfig(): ParsedFirmwareConfig {
		return inspectFirmware(this.code).config ?? this.parsedConfig;
	}

	public get uptimeMs(): number {
		return Math.max(0, Date.now() - this.bootTimeMs);
	}

	private nowStamp(): string {
		const d = new Date();
		return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
	}

	public appendSerial(level: SerialLine['level'], text: string): void {
		const jsonEntries = level === 'json' ? tryParseJsonEntries(text) : null;
		this.readings.serialLines = [
			...this.serialLines.slice(-(MAX_SERIAL_LINES - 1)),
			{ id: this.serialSeq++, timestamp: this.nowStamp(), level, text, jsonEntries },
		];
	}

	public clearSerial(): void {
		this.readings.serialLines = [];
	}

	public clearI2CLog(): void {
		this.i2cLog = [];
	}

	public clearHistory(): void {
		this.readings.history = [];
		this.readings.latest = null;
		this.readings.message = undefined;
	}

	public selectExample(id: string): void {
		if (this.serialConnected) return;
		const ex = FIRMWARE_EXAMPLES.find((e) => e.id === id);
		if (!ex) return;
		// Console commands can start an example without touching any working file.
		this.flashSource(ex.code);
	}

	public applyPreset(preset: EnvironmentPreset): void {
		if (this.serialConnected) return;
		this.env.tempC = preset.tempC;
		this.env.humPct = preset.humPct;
		this.env.pressHpa = preset.pressHpa;
		this.env.lux = preset.lux;
		this.appendSerial(
			'sys',
			`Environment preset applied: ${preset.label} (${preset.tempC}°C, ${preset.humPct}%, ${preset.pressHpa} hPa, ${preset.lux} lx)`
		);
	}

	public toggleCable1(): void {
		if (this.serialConnected) return;
		this.cable1Connected = !this.cable1Connected;
		this.lastLightExperimentReading = null;
		if (!this.cable1Connected) {
			this.board.onCable1Disconnected();
			this.appendSerial(
				'warn',
				'STEMMA QT Cable #1 unplugged (Feather RP2350 ✕ BH1750). Both I2C sensors unpowered!'
			);
		} else {
			this.appendSerial('sys', 'STEMMA QT Cable #1 reconnected (Feather RP2350 ⇄ BH1750).');
		}
	}

	public toggleCable2(): void {
		if (this.serialConnected) return;
		this.cable2Connected = !this.cable2Connected;
		if (!this.cable2Connected) {
			this.board.onCable2Disconnected();
			this.appendSerial(
				'warn',
				'STEMMA QT Cable #2 unplugged (BH1750 ✕ BME280). BME280 disconnected from I2C1!'
			);
		} else {
			this.appendSerial('sys', 'STEMMA QT Cable #2 reconnected (BH1750 ⇄ BME280).');
		}
	}

	public toggleBH1750Address(): void {
		if (this.serialConnected) return;
		this.bh1750AddrHigh = !this.bh1750AddrHigh;
		this.lastLightExperimentReading = null;
		this.appendSerial(
			'sys',
			`BH1750 ADDR jumper set to ${this.bh1750AddrHigh ? 'HIGH (0x5C)' : 'LOW (0x23)'}`
		);
	}

	public toggleBME280Address(): void {
		if (this.serialConnected) return;
		this.bme280SdoHigh = !this.bme280SdoHigh;
		this.appendSerial(
			'sys',
			`BME280 SDO jumper set to ${this.bme280SdoHigh ? 'HIGH (0x77)' : 'LOW (0x76)'}`
		);
	}

	public enterBootloader(): void {
		if (!this.usbConnected || this.bootloaderMode || this.serialConnected) return;
		this.bootselPressed = true;
		this.pressReset();
	}

	public pressReset(): void {
		if (this.serialConnected) return;
		if (!this.usbConnected) {
			this.appendSerial('warn', 'Cannot reset: plug in USB-C power first.');
			return;
		}
		this.clearPendingTimers();
		this.resetSeq += 1;
		if (this.bootselPressed) {
			this.stopLoop();
			this.bootloaderMode = true;
			this.running = false;
			this.firmwareStatus = 'bootloader';
			this.redLedOn = false;
			this.neoPixel = { r: 0, g: 140, b: 255 };
			this.appendSerial(
				'sys',
				'Simulated RP2350 USB bootloader active. Blue is a simulator cue. No drive is mounted. Release BOOTSEL and click Flash & Run.'
			);
			return;
		}
		this.bootloaderMode = false;
		this.appendSerial('sys', 'Hardware RESET triggered on Adafruit Feather RP2350...');
		this.bootVirtualBoard();
	}

	public toggleBootsel(): void {
		if (this.serialConnected) return;
		this.bootselPressed = !this.bootselPressed;
		this.appendSerial(
			'sys',
			this.bootselPressed
				? 'BOOTSEL button held down (press RESET to enter RP2350 UF2 bootloader)'
				: 'BOOTSEL button released'
		);
	}

	public toggleRunPause(): void {
		if (this.serialConnected) return;
		if (!this.usbConnected) {
			this.powerOn();
			return;
		}
		if (this.bootloaderMode) {
			this.bootloaderMode = false;
			this.bootVirtualBoard();
			return;
		}
		this.running = !this.running;
		if (this.running) {
			this.firmwareStatus = 'running';
			this.startLoop();
			this.appendSerial('sys', 'RP2350 simulation resumed.');
		} else {
			this.firmwareStatus = 'paused';
			this.lastLightExperimentReading = null;
			this.stopLoop();
			this.appendSerial('sys', 'RP2350 simulation paused.');
		}
	}

	public parseFirmwareSource(source: string): ParsedFirmwareConfig {
		const activeEx = FIRMWARE_EXAMPLES.find((e) => e.id === this.activeExampleId);
		return parseFirmwareSource(source, activeEx?.mode ?? 'dashboard');
	}

	private applySketch(source: string): boolean {
		const checked = inspectFirmware(source);
		if (checked.error) {
			this.appendSerial('error', checked.error.message + ' ' + checked.error.detail);
			return false;
		}
		this.flashedCode = source;
		this.parsedConfig = checked.config;
		this.activeExampleId = checked.example.id;
		return true;
	}

	public flashAndRun(): void {
		this.flashSource(this.code);
	}

	private flashSource(source: string): void {
		if (this.serialConnected || !this.applySketch(source)) return;
		this.stopLoop();
		this.clearPendingTimers();
		if (!this.usbConnected) {
			this.usbConnected = true;
			this.booted = true;
			this.appendSerial('sys', 'USB-C 5V power connected automatically for flashing.');
		}
		this.bootloaderMode = false;
		this.bootselPressed = false;
		this.firmwareStatus = 'flashing';

		this.appendSerial('sys', 'Simulation only • Applying preset settings to the virtual board.');
		this.redLedOn = true;
		this.neoPixel = { r: 247, g: 164, b: 29 };
		this.scheduleFlash();
	}

	private scheduleFlash(): void {
		this.flashTimer = setTimeout(() => {
			this.flashTimer = null;
			this.bootVirtualBoard();
		}, 260);
	}

	public async runConsoleCommand(rawInput: string): Promise<void> {
		const raw = rawInput.trim();
		if (!raw) return;

		this.appendSerial('rx', raw);

		if (raw.toLowerCase().split(/\s+/)[0] === 'clear') {
			this.clearSerial();
			return;
		}

		if (this.serialConnected) {
			const session = this.serialReadings;
			const ok = await this.sendSerialCommand(raw);
			if (!ok && this.serialConnected && session === this.serialReadings) {
				this.appendSerial(
					'warn',
					'Could not write to USB Serial port (port may be read-only or closed).'
				);
			}
			return;
		}

		executeVirtualCommand(raw, {
			appendSerial: (level, text) => this.appendSerial(level, text),
			clearSerial: () => this.clearSerial(),
			pressReset: () => this.pressReset(),
			selectExample: (id) => this.selectExample(id),
			applyPreset: (preset) => this.applyPreset(preset),
			setRedLed: (on) => {
				this.redLedOn = on;
			},
			getStatus: () => ({
				firmwareStatus: this.firmwareStatus,
				bh1750Address: this.bh1750Address,
				bh1750Powered: this.bh1750Powered,
				bme280Address: this.bme280Address,
				bme280Powered: this.bme280Powered,
				latest: this.latest,
			}),
		});
	}

	// Practice boards load a verified lesson immediately, without a flash animation.
	public loadLesson(source: string): void {
		if (!this.isolated || this.serialConnected || !this.applySketch(source)) return;
		this.code = source;
		if (this.usbConnected) this.pressReset();
	}

	private bootVirtualBoard(): void {
		this.stopLoop();
		this.clearPendingTimers();
		this.bootTimeMs = Date.now();
		this.board.resetAll();
		this.redLedOn = false;
		this.lastI2CError = null;
		this.running = true;
		this.firmwareStatus = 'running';

		this.appendSerial(
			'info',
			`[Simulation] Booted Adafruit Feather RP2350 | I2C1 (GP2=SDA, GP3=SCL @ 100 kHz) | Mode: ${this.parsedConfig.mode}`
		);

		this.runVirtualCycle();
		this.startLoop();
	}

	// Lessons run their own isolated board. Keep the Playground state and any USB session intact.
	public setLearningActive(active: boolean): void {
		if (this.learningActive === active) return;
		this.learningActive = active;
		if (active) this.stopLoop();
		else if (this.booted && this.firmwareStatus === 'running') this.startLoop();
	}

	private startLoop(): void {
		this.stopLoop();
		if (this.learningActive || this.sourceMode !== 'virtual' || !this.running) return;
		this.tickTimer = setInterval(() => {
			this.runVirtualCycle();
		}, this.parsedConfig.pollIntervalMs);
	}

	private stopLoop(): void {
		if (this.tickTimer !== null) {
			clearInterval(this.tickTimer);
			this.tickTimer = null;
		}
	}

	private clearPendingTimers(): void {
		if (this.flashTimer !== null) {
			clearTimeout(this.flashTimer);
			this.flashTimer = null;
		}
		if (this.scanLedTimer !== null) {
			clearTimeout(this.scanLedTimer);
			this.scanLedTimer = null;
		}
	}

	public destroy(): void {
		this.destroyed = true;
		this.lightExperimentActive = false;
		this.lastLightExperimentReading = null;
		this.stopLoop();
		this.clearPendingTimers();
		this.broadcastChannel?.close();
		this.broadcastChannel = null;
		if (this.serialConnected) {
			void this.disconnectSerial();
		}
	}

	public sampleEnvironment(): void {
		this.runVirtualCycle();
	}

	private runVirtualCycle(): void {
		if (!this.usbConnected || this.firmwareStatus !== 'running' || this.sourceMode !== 'virtual') return;
		const lightOnly = this.lightExperimentActive;
		const config = this.parsedConfig;
		// Scope the experiment to virtual polling so the editor and environment settings stay intact.
		const env = lightOnly ? { ...this.env, noiseEnabled: false, dynamicWave: false } : this.env;
		const nowMs = Date.now();
		const result = this.board.runCycle({
			config,
			wiring: this.wiring,
			env,
			uptimeMs: this.uptimeMs,
			nowMs,
			currentRedLedOn: this.redLedOn,
			lightOnly,
		});

		this.recording = { flashedCode: this.flashedCode, config: { ...config }, wiring: this.wiring, lightOnly, result };

		if (result.transactions.length > 0) {
			const stamped: I2CTransaction[] = result.transactions.map((tx) => ({
				id: this.i2cSeq++,
				bus: 'I2C1',
				...tx,
			}));
			// Prepend newest frames in reverse execution order (newest first)
			this.i2cLog = [...stamped.reverse(), ...this.i2cLog].slice(0, MAX_I2C_LOG);
			this.lastI2CPulseAt = nowMs;
			this.lastI2CPulseTarget = result.pulseTarget;
		}

		this.lastI2CError = result.lastI2CError;
		this.redLedOn = result.redLedOn;
		this.neoPixel = result.neoPixel;

		if (lightOnly) {
			const sample = result.sample;
			this.lastLightExperimentReading =
				sample?.bh1750_ok && sample.neopixel !== null && sample.lux !== null && Number.isFinite(sample.lux)
					? {
							roomLux: env.lux,
							sensorLux: sample.lux,
							thresholdLux: config.luxDarkThreshold,
							ledHex: sample.neopixel,
						}
					: null;
		}

		if (result.sample) {
			this.pushTelemetry(result.sample);
		} else {
			// Scans report addresses only. Keep earlier samples in the chart history.
			this.virtualReadings.latest = null;
		}

		for (const evt of result.serialEvents) {
			this.appendSerial(evt.level, evt.text);
		}

		if (result.turnOffLedAfterMs !== undefined) {
			if (this.scanLedTimer !== null) clearTimeout(this.scanLedTimer);
			this.scanLedTimer = setTimeout(() => {
				this.scanLedTimer = null;
				this.redLedOn = false;
			}, result.turnOffLedAfterMs);
		}
	}

	private pushTelemetry(sample: TelemetrySample): void {
		this.readings.latest = sample;
		this.readings.history = [...this.history.slice(-(MAX_HISTORY - 1)), sample];
		this.broadcastChannel?.postMessage(sample);
	}

	// --- Real Hardware Web Serial Bridge (USB-C CDC @ 115200 baud) ---

	public async connectSerial(blinkOnly = false): Promise<'connected' | 'cancelled' | 'error'> {
		if (this.isolated) return 'cancelled';
		if (this.serialConnected || this.serialConnecting || this.serialDisconnecting || this.destroyed) {
			return 'cancelled';
		}
		this.serialError = null;
		this.serialConnectionLost = false;
		if (!this.serialSupported) {
			this.serialError = 'Web Serial API is not supported in this browser.';
			this.appendSerial('error', this.serialError);
			return 'error';
		}

		this.serialConnecting = true;
		try {
			const result = await this.serialTransport.connect({
				onConnected: () => {
					if (this.destroyed) return;
					this.stopLoop();
					if (this.flashTimer !== null) {
						clearTimeout(this.flashTimer);
						this.flashTimer = null;
					}
					this.serialReadings = emptyReadings();
					this.serialConnectedAt = Date.now();
					this.blinkSession = blinkOnly;
					this.sourceMode = 'serial';
					this.appendSerial('sys', 'Real board connected at 115200 baud. Waiting for MicroZig readings.');
				},
				onLine: (line) => {
					if (this.serialConnected && !this.destroyed) this.handleIncomingSerialLine(line);
				},
				onDisconnected: (reason) => {
					if (this.serialConnected) {
						this.serialConnectionLost = true;
						this.returnToSimulation(reason);
					} else {
						this.serialError = reason ?? 'Unable to open the serial port.';
						this.appendSerial('warn', `Web Serial: ${this.serialError}`);
					}
				},
			});
			if (this.destroyed && result === 'connected') {
				await this.serialTransport.disconnect();
				return 'cancelled';
			}
			return result;
		} finally {
			this.serialConnecting = false;
		}
	}

	public async sendSerialCommand(command: string): Promise<boolean> {
		if (!this.serialConnected) return false;
		return this.serialTransport.writeLine(command);
	}

	private handleIncomingSerialLine(line: string): void {
		if (line.startsWith('{') && line.endsWith('}')) {
			try {
				const parsed = JSON.parse(line) as Record<string, unknown>;
				this.appendSerial('json', line);
				if (!['lux', 'temp_c', 'hum_pct', 'press_hpa', 'led', 'neopixel', 'bh1750_ok', 'bme280_ok']
					.some((key) => Object.hasOwn(parsed, key))) return;

				const rawLux =
					typeof parsed.lux === 'number' && Number.isFinite(parsed.lux) && parsed.lux >= 0
						? parsed.lux
						: null;
				const rawTemp =
					typeof parsed.temp_c === 'number' && Number.isFinite(parsed.temp_c)
						? parsed.temp_c
						: null;
				const rawHum =
					typeof parsed.hum_pct === 'number' && Number.isFinite(parsed.hum_pct) && parsed.hum_pct >= 0 && parsed.hum_pct <= 100
						? parsed.hum_pct
						: null;
				const rawPress =
					typeof parsed.press_hpa === 'number' &&
					Number.isFinite(parsed.press_hpa) &&
					parsed.press_hpa > 0
						? parsed.press_hpa
						: null;

				const bhOk = typeof parsed.bh1750_ok === 'boolean' ? parsed.bh1750_ok : rawLux !== null;
				const bmeOk = typeof parsed.bme280_ok === 'boolean' ? parsed.bme280_ok
					: rawTemp !== null || rawHum !== null || rawPress !== null;

				const neoHex = typeof parsed.neopixel === 'string' && hexToRgb(parsed.neopixel)
					? parsed.neopixel
					: null;

				const sample: TelemetrySample = {
					t_ms: typeof parsed.t_ms === 'number' ? parsed.t_ms : Date.now() - this.serialConnectedAt,
					timestamp: Date.now(),
					temp_c: bmeOk ? rawTemp : null,
					hum_pct: bmeOk ? rawHum : null,
					press_hpa: bmeOk ? rawPress : null,
					lux: bhOk ? rawLux : null,
					led: typeof parsed.led === 'boolean' ? parsed.led : null,
					neopixel: neoHex,
					source: 'serial',
					bh1750_ok: bhOk,
					bme280_ok: bmeOk,
				};
				if (parsed.program === 'blink' && sample.led !== null) {
					sample.program = 'blink';
					this.blinkSession = true;
				}
				this.serialReadings.message = line;
				this.pushTelemetry(sample);
				return;
			} catch {
				// Fall through to plain serial line
			}
		}
		this.appendSerial('rx', line);
	}

	public async disconnectSerial(): Promise<void> {
		if (!this.serialConnected || this.serialDisconnecting) return;
		this.serialDisconnecting = true;
		try {
			await this.serialTransport.disconnect();
			this.returnToSimulation();
		} finally {
			this.serialDisconnecting = false;
		}
	}

	private returnToSimulation(reason?: string): void {
		if (!this.serialConnected) return;
		this.sourceMode = 'virtual';
		if (this.destroyed) return;
		if (reason) this.appendSerial('warn', `Web Serial: ${reason}`);
		this.appendSerial('sys', 'Real board disconnected. Switched back to Virtual Feather RP2350.');
		if (this.firmwareStatus === 'flashing') {
			this.scheduleFlash();
		} else if (this.usbConnected && this.running && !this.bootloaderMode) {
			this.startLoop();
		}
	}

	public exportCSV(): string {
		const header = 'timestamp_iso,t_ms,source,temp_c,hum_pct,press_hpa,lux,led,neopixel\n';
		const rows = this.history.map((s) =>
			[
				new Date(s.timestamp).toISOString(),
				s.t_ms,
				s.source,
				s.temp_c ?? '',
				s.hum_pct ?? '',
				s.press_hpa ?? '',
				s.lux ?? '',
				s.led,
				s.neopixel,
			].join(',')
		);
		return header + rows.join('\n');
	}
}

export const engine = new ZiggoloEngine();
