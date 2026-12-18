// Navigation validates deep links without loading the dictionary.
const ids = [
	'ack', 'actuator', 'address', 'bh1750', 'bme280', 'board', 'bootloader',
	'byte', 'code', 'constant', 'core', 'cpu', 'current', 'cycle',
	'data', 'dma', 'firmware', 'flash', 'flashing', 'gpio', 'ground',
	'hex', 'humidity', 'i2c', 'instruction', 'interval', 'led', 'lux',
	'microcontroller', 'microprocessor', 'microzig', 'nack', 'neopixel', 'peripheral', 'pin',
	'pio', 'power', 'pressure', 'program', 'ram', 'register', 'rp2350',
	'scl', 'sda', 'sensor', 'serial', 'sram', 'stemma', 'telemetry',
	'temperature', 'threshold', 'uf2', 'usb', 'variable', 'voltage', 'zig',
] as const;

export type TermId = (typeof ids)[number];
const knownIds = new Set<string>(ids);

export function isTermId(value: string): value is TermId {
	return knownIds.has(value);
}
