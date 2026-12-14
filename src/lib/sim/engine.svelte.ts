import { BH1750Emulator } from './bh1750';
import { BME280Emulator } from './bme280';
import { parseFirmwareSource } from './firmwareParser';
import { computeWorkspaceComfort, formatHexBytes, hexToRgb, rgbToHex } from './metrics';
import { FIRMWARE_EXAMPLES } from './presets';
import { WebSerialTransport } from './serialTransport';
import type {
  EnvironmentPreset,
  EnvironmentState,
  I2CTransaction,
  ParsedFirmwareConfig,
  RgbColor,
  SerialLine,
  TelemetrySample,
} from './types';

const MAX_HISTORY = 120;
const MAX_I2C_LOG = 80;
const MAX_SERIAL_LINES = 180;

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
    lux: 640,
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
  public firmwareStatus = $state<'running' | 'paused' | 'flashing' | 'bootloader'>('running');

  // Data source: Virtual RP2350 or Real Hardware via Web Serial API
  public sourceMode = $state<'virtual' | 'serial'>('virtual');
  public serialConnected = $state(false);
  public serialSupported = $state(WebSerialTransport.isSupported());

  // MicroZig Firmware editor state
  public activeExampleId = $state(FIRMWARE_EXAMPLES[0].id);
  public code = $state(FIRMWARE_EXAMPLES[0].code);
  public parsedConfig = $state<ParsedFirmwareConfig>({
    mode: 'dashboard',
    pollIntervalMs: 800,
    bh1750Addr: 0x23,
    bme280Addr: 0x76,
    tempWarnC: 28.0,
    luxDarkThreshold: 80.0,
  });

  // Live telemetry, I2C bus frames, and serial console
  public history = $state<TelemetrySample[]>([]);
  public latest = $state<TelemetrySample | null>(null);
  public i2cLog = $state<I2CTransaction[]>([]);
  public serialLines = $state<SerialLine[]>([]);

  // Emulated I2C sensor silicon
  private bh1750 = new BH1750Emulator();
  private bme280 = new BME280Emulator();

  private bootTimeMs = Date.now();
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private flashTimer: ReturnType<typeof setTimeout> | null = null;
  private scanLedTimer: ReturnType<typeof setTimeout> | null = null;
  private wavePhase = 0;
  private i2cSeq = 1;
  private serialSeq = 1;
  private initializedSensors = false;
  private booted = false;
  private broadcastChannel: BroadcastChannel | null = null;
  private serialTransport = new WebSerialTransport();

  constructor() {
    this.syncSensorAddresses();
    this.registerWindowApi();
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
    if (!this.broadcastChannel && typeof BroadcastChannel !== 'undefined') {
      this.broadcastChannel = new BroadcastChannel('ziggolo-telemetry');
    }
    if (!this.booted) {
      this.booted = true;
      this.bootVirtualBoard();
    } else if (this.sourceMode === 'virtual' && this.running && !this.bootloaderMode) {
      this.startLoop();
    }
  }

  public get bh1750Address(): number {
    return this.bh1750AddrHigh ? 0x5c : 0x23;
  }

  public get bme280Address(): number {
    return this.bme280SdoHigh ? 0x77 : 0x76;
  }

  public get bh1750Powered(): boolean {
    return this.cable1Connected;
  }

  public get bme280Powered(): boolean {
    return this.cable1Connected && this.cable2Connected;
  }

  public get uptimeMs(): number {
    return Math.max(0, Date.now() - this.bootTimeMs);
  }

  private syncSensorAddresses(): void {
    this.bh1750.address = this.bh1750Address;
    this.bme280.address = this.bme280Address;
  }

  private nowStamp(): string {
    const d = new Date();
    return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
  }

  public appendSerial(level: SerialLine['level'], text: string): void {
    const jsonEntries = level === 'json' ? tryParseJsonEntries(text) : null;
    this.serialLines = [
      ...this.serialLines.slice(-(MAX_SERIAL_LINES - 1)),
      { id: this.serialSeq++, timestamp: this.nowStamp(), level, text, jsonEntries },
    ];
  }

  public clearSerial(): void {
    this.serialLines = [];
  }

  public clearI2CLog(): void {
    this.i2cLog = [];
  }

  public clearHistory(): void {
    this.history = [];
    this.latest = null;
  }

  public selectExample(id: string): void {
    const ex = FIRMWARE_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    this.activeExampleId = ex.id;
    this.code = ex.code;
    this.flashAndRun();
  }

  public applyPreset(preset: EnvironmentPreset): void {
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
    this.cable1Connected = !this.cable1Connected;
    if (!this.cable1Connected) {
      this.bh1750.reset();
      this.bme280.reset();
      this.initializedSensors = false;
      this.appendSerial(
        'warn',
        'STEMMA QT Cable #1 unplugged (Feather RP2350 ✕ BH1750). Both I2C sensors unpowered!'
      );
    } else {
      this.appendSerial('sys', 'STEMMA QT Cable #1 reconnected (Feather RP2350 ⇄ BH1750).');
    }
  }

  public toggleCable2(): void {
    this.cable2Connected = !this.cable2Connected;
    if (!this.cable2Connected) {
      this.bme280.reset();
      this.appendSerial(
        'warn',
        'STEMMA QT Cable #2 unplugged (BH1750 ✕ BME280). BME280 disconnected from I2C1!'
      );
    } else {
      this.appendSerial('sys', 'STEMMA QT Cable #2 reconnected (BH1750 ⇄ BME280).');
    }
  }

  public toggleBH1750Address(): void {
    this.bh1750AddrHigh = !this.bh1750AddrHigh;
    this.syncSensorAddresses();
    this.appendSerial(
      'sys',
      `BH1750 ADDR jumper set to ${this.bh1750AddrHigh ? 'HIGH (0x5C)' : 'LOW (0x23)'}`
    );
  }

  public toggleBME280Address(): void {
    this.bme280SdoHigh = !this.bme280SdoHigh;
    this.syncSensorAddresses();
    this.appendSerial(
      'sys',
      `BME280 SDO jumper set to ${this.bme280SdoHigh ? 'HIGH (0x77)' : 'LOW (0x76)'}`
    );
  }

  public pressReset(): void {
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
        'RP2350 Bootrom active: Mounted mass-storage drive "RP2350" (UF2 Bootloader). Release BOOTSEL & click Flash & Run.'
      );
      return;
    }
    this.bootloaderMode = false;
    this.appendSerial('sys', 'Hardware RESET triggered on Adafruit Feather RP2350...');
    this.bootVirtualBoard();
  }

  public toggleBootsel(): void {
    this.bootselPressed = !this.bootselPressed;
    this.appendSerial(
      'sys',
      this.bootselPressed
        ? 'BOOTSEL button held down (press RESET to enter RP2350 UF2 bootloader)'
        : 'BOOTSEL button released'
    );
  }

  public toggleRunPause(): void {
    if (this.bootloaderMode) {
      this.bootloaderMode = false;
      this.bootVirtualBoard();
      return;
    }
    this.running = !this.running;
    if (this.running) {
      this.firmwareStatus = 'running';
      this.startLoop();
      this.appendSerial('sys', 'RP2350 CPU resumed.');
    } else {
      this.firmwareStatus = 'paused';
      this.stopLoop();
      this.appendSerial('sys', 'RP2350 CPU halted.');
    }
  }

  public parseFirmwareSource(source: string): ParsedFirmwareConfig {
    const activeEx = FIRMWARE_EXAMPLES.find((e) => e.id === this.activeExampleId);
    return parseFirmwareSource(source, activeEx?.mode ?? 'dashboard');
  }

  public flashAndRun(): void {
    this.stopLoop();
    this.clearPendingTimers();
    if (this.serialConnected) {
      void this.disconnectSerial();
    }
    this.sourceMode = 'virtual';
    this.bootloaderMode = false;
    this.bootselPressed = false;
    this.firmwareStatus = 'flashing';
    this.parsedConfig = this.parseFirmwareSource(this.code);

    this.appendSerial('sys', '$ zig build -Doptimize=ReleaseSmall (target: rp2350 / MicroZig)');
    this.redLedOn = true;
    this.neoPixel = { r: 247, g: 164, b: 29 };

    this.flashTimer = setTimeout(() => {
      this.flashTimer = null;
      const kb = (14.2 + (this.code.length % 70) / 10).toFixed(1);
      this.appendSerial(
        'sys',
        `Built zig-out/firmware/ziggolo.uf2 (${kb} KB) — Flashing RP2350 Flash (8 MB QSPI)...`
      );
      this.bootVirtualBoard();
    }, 260);
  }

  private bootVirtualBoard(): void {
    this.stopLoop();
    this.clearPendingTimers();
    this.bootTimeMs = Date.now();
    this.bh1750.reset();
    this.bme280.reset();
    this.initializedSensors = false;
    this.lastI2CError = null;
    this.running = true;
    this.firmwareStatus = 'running';
    this.parsedConfig = this.parseFirmwareSource(this.code);

    this.appendSerial(
      'info',
      `[MicroZig RP2350] Booted Adafruit Feather RP2350 @ 150 MHz | I2C1 (GP2=SDA, GP3=SCL @ 100 kHz) | Mode: ${this.parsedConfig.mode}`
    );

    // Run one immediate cycle then schedule interval
    this.runVirtualCycle();
    this.startLoop();
  }

  private startLoop(): void {
    this.stopLoop();
    if (this.sourceMode !== 'virtual' || !this.running) return;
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
    this.stopLoop();
    this.clearPendingTimers();
    this.broadcastChannel?.close();
    this.broadcastChannel = null;
    if (this.serialConnected) {
      void this.disconnectSerial();
    }
  }

  // --- Low-Level Emulated RP2350 I2C1 Bus ---

  private getSampledEnvironment(): {
    tempC: number;
    humPct: number;
    pressHpa: number;
    lux: number;
  } {
    let { tempC, humPct, pressHpa, lux } = this.env;

    if (this.env.dynamicWave) {
      this.wavePhase += 0.28;
      tempC += Math.sin(this.wavePhase * 0.7) * 2.4;
      humPct += Math.cos(this.wavePhase * 0.5) * 6.5;
      pressHpa += Math.sin(this.wavePhase * 0.25) * 1.8;
      lux += Math.sin(this.wavePhase * 1.1) * Math.max(40, lux * 0.25);
    }

    if (this.env.noiseEnabled) {
      tempC += (Math.random() - 0.5) * 0.14;
      humPct += (Math.random() - 0.5) * 0.6;
      pressHpa += (Math.random() - 0.5) * 0.12;
      lux += (Math.random() - 0.5) * Math.max(1.2, lux * 0.015);
    }

    return {
      tempC: Math.max(-40, Math.min(85, tempC)),
      humPct: Math.max(0, Math.min(100, humPct)),
      pressHpa: Math.max(300, Math.min(1100, pressHpa)),
      lux: Math.max(0, Math.min(65535, lux)),
    };
  }

  private deviceNameForAddr(addr: number): string {
    if (addr === this.bh1750Address) return 'BH1750';
    if (addr === this.bme280Address) return 'BME280';
    return 'Unknown';
  }

  private logI2C(tx: Omit<I2CTransaction, 'id' | 'timestampMs' | 'bus'>): void {
    this.i2cLog = [
      {
        id: this.i2cSeq++,
        timestampMs: this.uptimeMs,
        bus: 'I2C1',
        ...tx,
      },
      ...this.i2cLog.slice(0, MAX_I2C_LOG - 1),
    ];
  }

  private i2cWrite(addr: number, bytes: number[], note: string): boolean {
    this.syncSensorAddresses();
    let ack = false;
    if (this.bh1750Powered && addr === this.bh1750.address) {
      ack = this.bh1750.write(bytes);
      this.lastI2CPulseTarget = 'bh1750';
    } else if (this.bme280Powered && addr === this.bme280.address) {
      ack = this.bme280.write(bytes);
      this.lastI2CPulseTarget = 'bme280';
    }
    this.lastI2CPulseAt = Date.now();
    this.logI2C({
      address: addr,
      deviceName: this.deviceNameForAddr(addr),
      direction: 'W',
      txBytes: bytes,
      rxBytes: [],
      ack,
      note,
    });
    return ack;
  }

  private i2cRead(
    addr: number,
    length: number,
    env: { tempC: number; humPct: number; pressHpa: number; lux: number },
    note: string
  ): number[] | null {
    this.syncSensorAddresses();
    let rx: number[] | null = null;
    if (this.bh1750Powered && addr === this.bh1750.address) {
      rx = this.bh1750.read(length, env.lux);
      this.lastI2CPulseTarget = 'bh1750';
    } else if (this.bme280Powered && addr === this.bme280.address) {
      rx = this.bme280.read(length, env);
      this.lastI2CPulseTarget = 'bme280';
    }
    this.lastI2CPulseAt = Date.now();
    this.logI2C({
      address: addr,
      deviceName: this.deviceNameForAddr(addr),
      direction: 'R',
      txBytes: [],
      rxBytes: rx ?? [],
      ack: rx !== null,
      note,
    });
    return rx;
  }

  private i2cWriteThenRead(
    addr: number,
    txBytes: number[],
    rxLen: number,
    env: { tempC: number; humPct: number; pressHpa: number; lux: number },
    note: string
  ): number[] | null {
    this.syncSensorAddresses();
    let rx: number[] | null = null;
    if (this.bh1750Powered && addr === this.bh1750.address) {
      this.bh1750.write(txBytes);
      rx = this.bh1750.read(rxLen, env.lux);
      this.lastI2CPulseTarget = 'bh1750';
    } else if (this.bme280Powered && addr === this.bme280.address) {
      this.bme280.write(txBytes);
      rx = this.bme280.read(rxLen, env);
      this.lastI2CPulseTarget = 'bme280';
    }
    this.lastI2CPulseAt = Date.now();
    this.logI2C({
      address: addr,
      deviceName: this.deviceNameForAddr(addr),
      direction: 'W+R',
      txBytes,
      rxBytes: rx ?? [],
      ack: rx !== null,
      note,
    });
    return rx;
  }

  private ensureSensorsInitialized(): { bhOk: boolean; bmeOk: boolean } {
    const cfg = this.parsedConfig;
    let bhOk = true;
    let bmeOk = true;
    if (!this.initializedSensors || !this.bh1750.poweredOn) {
      const a1 = this.i2cWrite(cfg.bh1750Addr, [0x01], 'BH1750 Power On');
      const a2 = a1 && this.i2cWrite(cfg.bh1750Addr, [0x10], 'BH1750 Cont H-Res (1 lx)');
      bhOk = a2;
    }
    if (!this.initializedSensors || this.bme280.ctrlMeas === 0x00) {
      const b0 = this.i2cWrite(cfg.bme280Addr, [0xf5, 0xa0], 'BME280 config (sleep mode)');
      const b1 = b0 && this.i2cWrite(cfg.bme280Addr, [0xf2, 0x01], 'BME280 ctrl_hum = 1x');
      const b2 = b1 && this.i2cWrite(cfg.bme280Addr, [0xf4, 0x27], 'BME280 ctrl_meas = Normal');
      bmeOk = b2;
    }
    if (bhOk && bmeOk) {
      this.initializedSensors = true;
    }
    return { bhOk, bmeOk };
  }

  private runVirtualCycle(): void {
    if (!this.running || this.sourceMode !== 'virtual') return;
    const cfg = this.parsedConfig;
    const sampled = this.getSampledEnvironment();

    if (cfg.mode === 'scan') {
      this.runBusScanCycle(sampled);
      return;
    }

    this.redLedOn = !this.redLedOn;
    this.ensureSensorsInitialized();

    // Optional Chip ID verify in raw mode
    let chipIdHex = 'NACK';
    if (cfg.mode === 'raw') {
      const idBytes = this.i2cWriteThenRead(
        cfg.bme280Addr,
        [0xd0],
        1,
        sampled,
        'BME280 Chip ID (0xD0)'
      );
      if (idBytes) {
        chipIdHex = '0x' + idBytes[0].toString(16).toUpperCase().padStart(2, '0');
      }
    }

    // Read BH1750
    const lightBytes = this.i2cRead(cfg.bh1750Addr, 2, sampled, 'BH1750 Read Lux (2B)');
    const lux = lightBytes ? BH1750Emulator.rawToLux(lightBytes[0], lightBytes[1]) : null;

    // Read BME280 burst 0xF7..0xFE
    const bmeBytes = this.i2cWriteThenRead(
      cfg.bme280Addr,
      [0xf7],
      8,
      sampled,
      'BME280 Burst Read 0xF7..0xFE (8B)'
    );
    const bme = bmeBytes ? BME280Emulator.decodeBurst(bmeBytes) : null;

    // Error tracking
    if (!lightBytes && !bmeBytes) {
      this.lastI2CError = `I2C1 NACK at 0x${cfg.bh1750Addr.toString(16)} & 0x${cfg.bme280Addr.toString(16)} — check STEMMA QT cables`;
    } else if (!lightBytes) {
      this.lastI2CError = `I2C1 NACK at 0x${cfg.bh1750Addr.toString(16)} (BH1750) — check cable or ADDR jumper`;
    } else if (!bmeBytes) {
      this.lastI2CError = `I2C1 NACK at 0x${cfg.bme280Addr.toString(16)} (BME280) — check Cable #2 or SDO jumper`;
    } else {
      this.lastI2CError = null;
    }

    // Compute NeoPixel color according to firmware mode
    if (!lightBytes && !bmeBytes) {
      this.neoPixel = { r: 244, g: 63, b: 94 };
    } else if (cfg.mode === 'comfort') {
      const comfort = computeWorkspaceComfort(bme?.tempC ?? null, bme?.humPct ?? null, lux);
      this.neoPixel = comfort.rgb;
      if (comfort.score < 60) {
        this.redLedOn = true;
      }
    } else if (bme && bme.tempC >= cfg.tempWarnC) {
      this.neoPixel = { r: 255, g: 68, b: 68 };
    } else if (lux !== null && lux < cfg.luxDarkThreshold) {
      this.neoPixel = { r: 108, g: 99, b: 255 };
    } else {
      this.neoPixel = { r: 16, g: 214, b: 148 };
    }

    const neoHex = rgbToHex(this.neoPixel.r, this.neoPixel.g, this.neoPixel.b);
    const sample: TelemetrySample = {
      t_ms: this.uptimeMs,
      timestamp: Date.now(),
      temp_c: bme?.tempC ?? null,
      hum_pct: bme?.humPct ?? null,
      press_hpa: bme?.pressHpa ?? null,
      lux,
      led: this.redLedOn,
      neopixel: neoHex,
      source: 'virtual',
      bh1750_ok: lightBytes !== null,
      bme280_ok: bmeBytes !== null,
    };

    this.pushTelemetry(sample);

    // Emit serial output according to firmware mode
    if (cfg.mode === 'raw') {
      this.appendSerial(
        bmeBytes && lightBytes ? 'info' : 'warn',
        `BME280[0x${cfg.bme280Addr.toString(16)}] ID=${chipIdHex} RAW=[${formatHexBytes(bmeBytes ?? [])}] | BH1750[0x${cfg.bh1750Addr.toString(16)}] RAW=[${formatHexBytes(lightBytes ?? [])}] -> ${lux ?? 'ERR'} lx`
      );
    } else if (cfg.mode === 'comfort') {
      const comfort = computeWorkspaceComfort(sample.temp_c, sample.hum_pct, sample.lux);
      this.appendSerial(
        'json',
        JSON.stringify({
          t_ms: sample.t_ms,
          temp_c: sample.temp_c,
          hum_pct: sample.hum_pct,
          press_hpa: sample.press_hpa,
          lux: sample.lux,
          comfort: comfort.score,
          status: comfort.label,
          neopixel: neoHex,
        })
      );
    } else {
      if (this.lastI2CError) {
        this.appendSerial('error', `[I2C1] ${this.lastI2CError}`);
      }
      this.appendSerial(
        'json',
        JSON.stringify({
          t_ms: sample.t_ms,
          temp_c: sample.temp_c,
          hum_pct: sample.hum_pct,
          press_hpa: sample.press_hpa,
          lux: sample.lux,
          led: sample.led,
          neopixel: neoHex,
        })
      );
    }
  }

  private runBusScanCycle(sampled: {
    tempC: number;
    humPct: number;
    pressHpa: number;
    lux: number;
  }): void {
    this.redLedOn = true;
    this.lastI2CPulseTarget = 'scan';
    this.lastI2CPulseAt = Date.now();
    this.syncSensorAddresses();

    const found: { addr: number; name: string }[] = [];
    const probeAddrs = [0x23, 0x5c, 0x76, 0x77];

    for (const addr of probeAddrs) {
      const rx = this.i2cRead(
        addr,
        1,
        sampled,
        `I2C Scan Probe 0x${addr.toString(16).toUpperCase()}`
      );
      if (rx !== null) {
        found.push({ addr, name: this.deviceNameForAddr(addr) });
      }
    }

    if (found.length >= 2) {
      this.neoPixel = { r: 16, g: 214, b: 148 };
      this.lastI2CError = null;
    } else if (found.length === 1) {
      this.neoPixel = { r: 247, g: 164, b: 29 };
      this.lastI2CError = `Only 1 sensor found (${found[0].name})`;
    } else {
      this.neoPixel = { r: 244, g: 63, b: 94 };
      this.lastI2CError = 'No I2C devices found on STEMMA QT bus!';
    }

    const summary =
      found.length > 0
        ? found.map((f) => `0x${f.addr.toString(16).toUpperCase()} (${f.name})`).join(', ')
        : 'NONE (check STEMMA QT cables)';
    this.appendSerial('info', `[I2C1 Scan 0x08..0x77] Found ${found.length} device(s): ${summary}`);

    if (this.scanLedTimer !== null) clearTimeout(this.scanLedTimer);
    this.scanLedTimer = setTimeout(() => {
      this.scanLedTimer = null;
      this.redLedOn = false;
    }, 180);
  }

  private pushTelemetry(sample: TelemetrySample): void {
    this.latest = sample;
    this.history = [...this.history.slice(-(MAX_HISTORY - 1)), sample];
    this.broadcastChannel?.postMessage(sample);
  }

  // --- Real Hardware Web Serial Bridge (USB-C CDC @ 115200 baud) ---

  public async connectSerial(): Promise<void> {
    if (!this.serialSupported) {
      this.appendSerial(
        'error',
        'Web Serial API is not supported in this browser. Use Chrome, Edge, or Brave to connect a physical Feather RP2350.'
      );
      return;
    }

    const result = await this.serialTransport.connect({
      onConnected: () => {
        this.clearPendingTimers();
        this.stopLoop();
        this.sourceMode = 'serial';
        this.serialConnected = true;
        this.bootloaderMode = false;
        this.running = true;
        this.firmwareStatus = 'running';
        this.appendSerial(
          'sys',
          'Connected to real Adafruit Feather RP2350 via Web Serial (115200 baud). Listening for MicroZig NDJSON telemetry...'
        );
      },
      onLine: (line) => this.handleIncomingSerialLine(line),
      onDisconnected: (reason) => {
        const wasConnected = this.serialConnected;
        this.serialConnected = false;
        this.sourceMode = 'virtual';
        if (reason) {
          this.appendSerial('warn', `Web Serial: ${reason}`);
        }
        if (wasConnected) {
          this.appendSerial('sys', 'Switched back to Virtual Feather RP2350.');
          if (this.running && !this.bootloaderMode) {
            this.startLoop();
          }
        }
      },
    });

    if (result === 'cancelled') {
      // User dismissed browser port picker: leave current simulator state untouched.
      return;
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

        const rawLux = typeof parsed.lux === 'number' && Number.isFinite(parsed.lux) && parsed.lux >= 0
          ? parsed.lux
          : null;
        const rawTemp = typeof parsed.temp_c === 'number' && Number.isFinite(parsed.temp_c)
          ? parsed.temp_c
          : null;
        const rawHum = typeof parsed.hum_pct === 'number' && Number.isFinite(parsed.hum_pct)
          ? parsed.hum_pct
          : null;
        const rawPress = typeof parsed.press_hpa === 'number' && Number.isFinite(parsed.press_hpa) && parsed.press_hpa > 0
          ? parsed.press_hpa
          : null;

        const bhOk = typeof parsed.bh1750_ok === 'boolean' ? parsed.bh1750_ok : rawLux !== null;
        const bmeOk = typeof parsed.bme280_ok === 'boolean' ? parsed.bme280_ok : rawTemp !== null;

        const neoHex = typeof parsed.neopixel === 'string' ? parsed.neopixel : '#10d694';
        const parsedRgb = hexToRgb(neoHex);
        if (parsedRgb) {
          this.neoPixel = parsedRgb;
        }

        const sample: TelemetrySample = {
          t_ms: typeof parsed.t_ms === 'number' ? parsed.t_ms : this.uptimeMs,
          timestamp: Date.now(),
          temp_c: bmeOk ? rawTemp : null,
          hum_pct: bmeOk ? rawHum : null,
          press_hpa: bmeOk ? rawPress : null,
          lux: bhOk ? rawLux : null,
          led: Boolean(parsed.led ?? true),
          neopixel: neoHex,
          source: 'serial',
          bh1750_ok: bhOk,
          bme280_ok: bmeOk,
        };
        this.redLedOn = sample.led;
        this.lastI2CPulseAt = Date.now();
        this.pushTelemetry(sample);
        return;
      } catch {
        // Fall through to plain serial line
      }
    }
    this.appendSerial('rx', line);
  }

  public async disconnectSerial(): Promise<void> {
    const wasConnected = this.serialConnected;
    await this.serialTransport.disconnect();
    this.serialConnected = false;
    this.sourceMode = 'virtual';
    if (wasConnected) {
      this.appendSerial('sys', 'Disconnected Web Serial — switched back to Virtual Feather RP2350.');
      if (this.running && !this.bootloaderMode) {
        this.startLoop();
      }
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
