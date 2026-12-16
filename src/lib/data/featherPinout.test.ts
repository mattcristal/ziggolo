import { describe, expect, test } from 'bun:test';
import {
	BOTTOM_HEADER_PINS,
	CATEGORY_STYLE,
	DOC_TOPIC_HINTS,
	FEATHER_ACCESSORIES,
	FEATHER_PIN_MAP,
	TOP_HEADER_PINS,
	getFeatherPinLiveStatus,
	isFeatherDetailHoverId,
	type FeatherLiveSnapshot,
} from './featherPinout';
import { HARDWARE_DOC_MAP } from './hardwareDocs';

const POWERED_RUNNING: FeatherLiveSnapshot = {
	usbConnected: true,
	running: true,
	bootloaderMode: false,
	redLedOn: true,
	lastI2CError: null,
	i2cFrames: 12,
};

describe('featherPinout data', () => {
	test('defines all 12 top header pins, 16 bottom header pins, and battery/CHG accessories', () => {
		expect(TOP_HEADER_PINS.map((p) => p.label)).toEqual([
			'BAT',
			'EN',
			'USB',
			'13',
			'12',
			'11',
			'10',
			'9',
			'6',
			'5',
			'SCL',
			'SDA',
		]);
		expect(BOTTOM_HEADER_PINS.map((p) => p.label)).toEqual([
			'RST',
			'3V',
			'3V',
			'GND',
			'A0',
			'A1',
			'A2',
			'A3',
			'24',
			'25',
			'SCK',
			'MO',
			'MI',
			'RX',
			'TX',
			'PCS',
		]);
		expect(FEATHER_ACCESSORIES.map((p) => p.id)).toEqual(['jst_bat', 'chg_led']);
	});

	test('every entry has unique id, valid category, valid doc topic, and non-empty stats', () => {
		const all = [...TOP_HEADER_PINS, ...BOTTOM_HEADER_PINS, ...FEATHER_ACCESSORIES];
		const ids = new Set(all.map((p) => p.id));
		expect(ids.size).toBe(all.length);
		expect(Object.keys(FEATHER_PIN_MAP).length).toBe(all.length);

		for (const pin of all) {
			expect(isFeatherDetailHoverId(pin.id)).toBe(true);
			expect(CATEGORY_STYLE[pin.category]).toBeDefined();
			expect(HARDWARE_DOC_MAP[pin.docTopic]).toBeDefined();
			expect(DOC_TOPIC_HINTS[pin.docTopic].length).toBeGreaterThan(0);
			expect(pin.summary.length).toBeGreaterThan(20);
			expect(pin.stats.length).toBeGreaterThanOrEqual(2);
		}
		expect(isFeatherDetailHoverId('rp2350')).toBe(false);
		expect(isFeatherDetailHoverId('unknown_pin')).toBe(false);
	});

	test('reflects live power, LED, CHG, and I2C fault states', () => {
		const unpowered: FeatherLiveSnapshot = {
			...POWERED_RUNNING,
			usbConnected: false,
			running: false,
			redLedOn: false,
		};

		expect(getFeatherPinLiveStatus('chg_led', unpowered).text).toContain('off');
		expect(getFeatherPinLiveStatus('chg_led', POWERED_RUNNING).text).toContain('Amber');
		expect(getFeatherPinLiveStatus('pin_usb', POWERED_RUNNING).text).toContain('+5.0 V');
		expect(getFeatherPinLiveStatus('pin_3v', unpowered).text).toContain('unpowered');
		expect(getFeatherPinLiveStatus('pin_gnd', unpowered).text).toContain('0 V');

		expect(getFeatherPinLiveStatus('pin_13', POWERED_RUNNING).text).toContain('HIGH');
		expect(
			getFeatherPinLiveStatus('pin_13', { ...POWERED_RUNNING, redLedOn: false }).text
		).toContain('LOW');

		expect(getFeatherPinLiveStatus('pin_sda', POWERED_RUNNING).text).toContain('12 logged frames');
		expect(
			getFeatherPinLiveStatus('pin_scl', {
				...POWERED_RUNNING,
				lastI2CError: 'NACK @ 0x23',
			}).text
		).toContain('NACK @ 0x23');
	});
});
