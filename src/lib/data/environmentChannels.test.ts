import { describe, expect, test } from 'bun:test';
import {
	HUMIDITY_STATES,
	LIGHT_STATES,
	PRESET_VISUALS,
	PRESSURE_STATES,
	TEMP_STATES,
	getHumidityState,
	getLightState,
	getPressureState,
	getTempState,
} from './environmentChannels';
import { HARDWARE_DOC_MAP, HARDWARE_DOC_TOPICS } from './hardwareDocs';
import { sensors } from './sensors';
import { VirtualI2CBoard } from '../sim/virtualBus';
import { ENVIRONMENT_PRESETS } from '../sim/presets';

describe('environmentChannels classifiers', () => {
	test('classifies ambient light states across all bands and boundaries', () => {
		expect(getLightState(0).id).toBe('pitch-dark');
		expect(getLightState(9.9).id).toBe('pitch-dark');
		expect(getLightState(10).id).toBe('dim-night');
		expect(getLightState(79.9).id).toBe('dim-night');
		expect(getLightState(80).id).toBe('indoor');
		expect(getLightState(299.9).id).toBe('indoor');
		expect(getLightState(300).id).toBe('bright-desk');
		expect(getLightState(999.9).id).toBe('bright-desk');
		expect(getLightState(1000).id).toBe('overcast');
		expect(getLightState(9999.9).id).toBe('overcast');
		expect(getLightState(10000).id).toBe('direct-sun');
		expect(getLightState(65535).id).toBe('direct-sun');
	});

	test('classifies temperature states across all bands and boundaries', () => {
		expect(getTempState(-10).id).toBe('freezing');
		expect(getTempState(3.9).id).toBe('freezing');
		expect(getTempState(4).id).toBe('cold');
		expect(getTempState(15.9).id).toBe('cold');
		expect(getTempState(16).id).toBe('cool');
		expect(getTempState(19.9).id).toBe('cool');
		expect(getTempState(20).id).toBe('comfortable');
		expect(getTempState(25.9).id).toBe('comfortable');
		expect(getTempState(26).id).toBe('warm');
		expect(getTempState(31.9).id).toBe('warm');
		expect(getTempState(32).id).toBe('hot');
		expect(getTempState(55).id).toBe('hot');
	});

	test('classifies humidity states across all bands and boundaries', () => {
		expect(getHumidityState(0).id).toBe('very-dry');
		expect(getHumidityState(24.9).id).toBe('very-dry');
		expect(getHumidityState(25).id).toBe('dry');
		expect(getHumidityState(34.9).id).toBe('dry');
		expect(getHumidityState(35).id).toBe('comfortable');
		expect(getHumidityState(65).id).toBe('comfortable');
		expect(getHumidityState(65.1).id).toBe('humid');
		expect(getHumidityState(80).id).toBe('humid');
		expect(getHumidityState(80.1).id).toBe('steamy');
		expect(getHumidityState(100).id).toBe('steamy');
	});

	test('classifies pressure states across all bands and boundaries', () => {
		expect(getPressureState(950).id).toBe('storm');
		expect(getPressureState(994.9).id).toBe('storm');
		expect(getPressureState(995).id).toBe('unsettled');
		expect(getPressureState(1008.9).id).toBe('unsettled');
		expect(getPressureState(1009).id).toBe('fair');
		expect(getPressureState(1022).id).toBe('fair');
		expect(getPressureState(1022.1).id).toBe('high');
		expect(getPressureState(1050).id).toBe('high');
	});

	test('every channel preset targetValue maps back to its own state', () => {
		for (const state of LIGHT_STATES) {
			expect(getLightState(state.targetValue).id).toBe(state.id);
		}
		for (const state of TEMP_STATES) {
			expect(getTempState(state.targetValue).id).toBe(state.id);
		}
		for (const state of HUMIDITY_STATES) {
			expect(getHumidityState(state.targetValue).id).toBe(state.id);
		}
		for (const state of PRESSURE_STATES) {
			expect(getPressureState(state.targetValue).id).toBe(state.id);
		}
	});
});

describe('static catalog integrity', () => {
	test('each Environment setting maps to the matching Dashboard reading', () => {
		const env = { ...ENVIRONMENT_PRESETS[0], noiseEnabled: false, dynamicWave: false };
		const { sample } = new VirtualI2CBoard().runCycle({
			config: {
				mode: 'dashboard', pollIntervalMs: 800, bh1750Addr: 0x23,
				bme280Addr: 0x76, tempWarnC: 28, luxDarkThreshold: 80
			},
			wiring: {
				cable1Connected: true, cable2Connected: true,
				bh1750AddrHigh: false, bme280SdoHigh: false
			},
			env, uptimeMs: 1000, nowMs: 1000, currentRedLedOn: false
		});
		expect(sensors.map(sensor => sensor.setting)).toEqual(['tempC', 'humPct', 'pressHpa', 'lux']);
		for (const sensor of sensors) {
			expect(sample?.[sensor.field]).toBeCloseTo(env[sensor.setting], 0);
		}
	});

	test('PRESET_VISUALS defines an icon entry for every ENVIRONMENT_PRESETS item', () => {
		for (const preset of ENVIRONMENT_PRESETS) {
			const visual = PRESET_VISUALS[preset.id];
			expect(visual).toBeDefined();
			expect(typeof visual.icon).toBe('function');
			expect(visual.iconBoxClass.length).toBeGreaterThan(0);
		}
	});

	test('HARDWARE_DOC_MAP indexes every topic in HARDWARE_DOC_TOPICS with complete metadata', () => {
		expect(HARDWARE_DOC_TOPICS.length).toBe(6);
		for (const topic of HARDWARE_DOC_TOPICS) {
			expect(HARDWARE_DOC_MAP[topic.id]).toBe(topic);
			expect(topic.stats.length).toBeGreaterThan(0);
			expect(topic.highlights.length).toBeGreaterThan(0);
			expect(topic.specs.length).toBeGreaterThan(0);
			expect(topic.wiringNotes.length).toBeGreaterThan(0);
			expect(topic.codeSnippet.trim().length).toBeGreaterThan(0);
		}
	});
});
