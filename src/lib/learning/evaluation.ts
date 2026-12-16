import type { ZiggoloEngine } from '../sim/engine.svelte';
import { OFFICE_LUX } from '../sim/presets';
import { roomLimits, warningLimits } from './activities';
import { verified, type Outcome } from './labs';
import type { Step } from './types';

export function canAdvance(step: Step, e: ZiggoloEngine, choice?: number, outcome?: Outcome): boolean {
	if (step.question && choice !== step.question.answer) return false;
	if (step.lab) return !!outcome && verified(step.lab, e, outcome);
	if (!step.goal) return true;
	const s = e.latest;
	if (!e.running || e.firmwareStatus !== 'running' || !e.usbConnected || s?.source !== 'virtual') return false;
	if (step.goal === 'power') return !!s.neopixel && s.neopixel !== '#000000';
	if (!e.cable1Connected || !s.bh1750_ok || s.lux === null) return false;
	const dark = s.neopixel === '#6c63ff';
	const threshold = e.parsedConfig.luxDarkThreshold;
	const loaded = !e.hasUnflashedChanges && e.parsedConfig.mode === 'dashboard';
	switch (step.goal) {
		case 'lamp': return loaded && roomLimits.includes(threshold) && s.neopixel === '#10d694';
		case 'daylight': return loaded && roomLimits.includes(threshold) && e.env.lux > OFFICE_LUX &&
			s.lux > OFFICE_LUX && s.neopixel === '#10d694';
		case 'dark': return dark && e.env.lux < threshold && s.lux < threshold;
		case 'bright': return s.neopixel === '#10d694' && e.env.lux >= threshold && s.lux >= threshold;
		case 'missing': return !e.cable2Connected && !s.bme280_ok && s.temp_c === null;
	}
	if (!e.cable2Connected || !s.bme280_ok || s.temp_c === null || s.hum_pct === null || s.press_hpa === null) return false;
	switch (step.goal) {
		case 'warning':
		case 'normal':
		case 'hot': {
			const limit = e.parsedConfig.tempWarnC;
			if (!loaded || !warningLimits.includes(limit)) return false;
			if (step.goal === 'hot') return s.neopixel === '#ff4444' && e.env.tempC >= limit && s.temp_c >= limit;
			return s.neopixel === '#10d694' && s.temp_c < limit && (step.goal === 'warning' ||
				(e.env.tempC >= 18 && e.env.tempC <= 21 && Math.abs(e.env.tempC - s.temp_c) < 0.1));
		}
		case 'pressure': return e.env.pressHpa < 1000 && s.press_hpa < 1000;
		case 'station':
		case 'tropical': return (step.goal !== 'station' || (e.env.pressHpa < 1000 && s.press_hpa < 1000)) &&
			e.env.tempC >= 30 && e.env.humPct >= 70 && s.temp_c >= 29.95 && s.hum_pct >= 69.9;
		case 'messages': return s.lux < 300 && s.temp_c > 26 && e.env.lux < 300 && e.env.tempC > 26 &&
			[0x23, 0x76].every(address => e.i2cLog.some(t => t.address === address && t.ack && t.rxBytes.length));
		case 'edit': return loaded && threshold === 200 && s.neopixel === '#10d694';
		case 'office': return loaded && threshold > OFFICE_LUX && dark && Math.abs(s.lux - OFFICE_LUX) < 1;
		case 'rise': return e.env.tempC >= 32 && s.temp_c > 31.5 && e.history.some(x => x.temp_c !== null && x.temp_c < 25);
		case 'repair': return !e.lastI2CError;
		case 'configure': return loaded && roomLimits.includes(threshold) && s.neopixel === '#10d694';
		case 'night': return dark && e.env.lux < threshold && s.lux < threshold;
		case 'inspect':
		case 'heat': return s.neopixel === '#ff4444' && s.temp_c >= 28 && e.env.tempC >= 28 && e.env.lux < threshold && s.lux < threshold;
	}
}
