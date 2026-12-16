export interface EnvironmentState {
  tempC: number;      // -40 to 85 °C
  humPct: number;     // 0 to 100 %RH
  pressHpa: number;   // 300 to 1100 hPa
  lux: number;        // 0 to 65535 lx
  noiseEnabled: boolean;
  dynamicWave: boolean;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface LightExperimentReading {
  roomLux: number;
  sensorLux: number;
  thresholdLux: number;
  ledHex: string;
}

export interface I2CTransaction {
  id: number;
  timestampMs: number;
  bus: 'I2C1';
  address: number;
  deviceName: string;
  direction: 'W' | 'R' | 'W+R';
  txBytes: number[];
  rxBytes: number[];
  ack: boolean;
  note: string;
}

export interface TelemetrySample {
  program?: 'blink';
  t_ms: number;
  timestamp: number;
  temp_c: number | null;
  hum_pct: number | null;
  press_hpa: number | null;
  lux: number | null;
  led: boolean | null;
  neopixel: string | null;
  source: 'virtual' | 'serial';
  bh1750_ok: boolean;
  bme280_ok: boolean;
}

export type FirmwareMode = 'dashboard' | 'scan' | 'comfort' | 'raw';

export interface ParsedFirmwareConfig {
  mode: FirmwareMode;
  pollIntervalMs: number;
  bh1750Addr: number;
  bme280Addr: number;
  tempWarnC: number;
  luxDarkThreshold: number;
}

export interface SerialLine {
  id: number;
  timestamp: string;
  level: 'info' | 'json' | 'warn' | 'error' | 'sys' | 'rx';
  text: string;
  jsonEntries?: [string, unknown][] | null;
}

export interface FirmwareExample {
  id: string;
  name: string;
  filename: string;
  description: string;
  mode: FirmwareMode;
  code: string;
}

export interface EnvironmentPreset {
  id: string;
  label: string;
  icon: string;
  description: string;
  tempC: number;
  humPct: number;
  pressHpa: number;
  lux: number;
}
