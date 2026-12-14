import type { FirmwareMode, ParsedFirmwareConfig } from './types';

function parseFiniteFloat(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function parseFiniteInt(
  raw: string | undefined,
  radix: number,
  fallback: number,
  min: number,
  max: number
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, radix);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export function parseFirmwareSource(
  source: string,
  fallbackMode: FirmwareMode = 'dashboard'
): ParsedFirmwareConfig {
  let mode: FirmwareMode = fallbackMode;
  if (/for\s*\(\s*0x08\.\.0x78\s*\)|i2c_scan|Bus Scanner/i.test(source)) {
    mode = 'scan';
  } else if (/Register Inspector|0xD0 == 0x60|register_dump/i.test(source)) {
    mode = 'raw';
  } else if (/Comfort Beacon|comfort score/i.test(source)) {
    mode = 'comfort';
  } else if (/BH1750_ADDR|BME280_ADDR|usb_cdc|usbWriteAll/i.test(source)) {
    mode = 'dashboard';
  }

  const pollMatch =
    source.match(/POLL_INTERVAL_MS[^=]*=\s*(\d+)/) ??
    source.match(/sleepWhileServicingUsb\((\d+)\)/) ??
    source.match(/sleep_ms\((\d+)\)/);
  const pollIntervalMs = parseFiniteInt(pollMatch?.[1], 10, 800, 200, 5000);

  const bhMatch = source.match(/BH1750_ADDR[^=]*=\s*0x([0-9a-fA-F]+)/);
  const bh1750Addr = parseFiniteInt(bhMatch?.[1], 16, 0x23, 0x08, 0x77);

  const bmeMatch = source.match(/BME280_ADDR[^=]*=\s*0x([0-9a-fA-F]+)/);
  const bme280Addr = parseFiniteInt(bmeMatch?.[1], 16, 0x76, 0x08, 0x77);

  const tempWarnMatch = source.match(/TEMP_WARN_C[^=]*=\s*(-?\d+(?:\.\d+)?)/);
  const tempWarnC = parseFiniteFloat(tempWarnMatch?.[1], 28.0, -40, 85);

  const luxDarkMatch = source.match(/LUX_DARK_THRESHOLD[^=]*=\s*(\d+(?:\.\d+)?)/);
  const luxDarkThreshold = parseFiniteFloat(luxDarkMatch?.[1], 80.0, 0, 65535);

  return {
    mode,
    pollIntervalMs,
    bh1750Addr,
    bme280Addr,
    tempWarnC,
    luxDarkThreshold,
  };
}
