import { VirtualI2CBoard, type CycleRecording } from '../sim/virtualBus';
import { address, explain, trySettings } from './howItWorks';

function practiceBoard(): CycleRecording {
	const config = {
		mode: 'dashboard', pollIntervalMs: 1000, bh1750Addr: 0x23,
		bme280Addr: 0x76, tempWarnC: 28, luxDarkThreshold: 400
	} as const;
	const wiring = { cable1Connected: true, cable2Connected: true, bh1750AddrHigh: false, bme280SdoHigh: false };
	const result = new VirtualI2CBoard().runCycle({
		config, wiring, lightOnly: true, currentRedLedOn: false, uptimeMs: 0, nowMs: 0,
		env: { lux: 640, tempC: 23, humPct: 46, pressHpa: 1015, noiseEnabled: false, dynamicWave: false }
	});
	return { config, wiring, lightOnly: true, result };
}

const base = practiceBoard();
export function measure(lux: number) {
	const cycle = trySettings(base, lux, base.config.luxDarkThreshold);
	const reply = explain(cycle, 'light').find(step => step.transfer?.direction === 'reply')!;
	return { cycle, reply, brightness: cycle.result.sample!.lux!, limit: cycle.config.luxDarkThreshold };
}

export const weights = [128, 64, 32, 16, 8, 4, 2, 1] as const;
export function byteView(value: number) {
	return { binary: value.toString(2).padStart(8, '0'), hex: address(value) };
}

export const predictions = ['Program only', 'Count only', 'Both', 'Neither'];
export type Counter =
	| { phase: 'ready'; count: null }
	| { phase: 'running'; count: number }
	| { phase: 'off'; count: null; before: number; prediction?: string }
	| { phase: 'restarted'; count: number; before: number; prediction: string };

export function advance(state: Counter, action: 'start' | 'tick' | 'cut' | 'connect'): Counter {
	if (state.phase === 'ready' && action === 'start') return { phase: 'running', count: 0 };
	if (state.phase === 'off' && state.prediction && action === 'connect') {
		return { phase: 'restarted', count: 0, before: state.before, prediction: state.prediction };
	}
	if (state.count !== null) {
		if (action === 'tick') return { ...state, count: state.count + 1 };
		if (action === 'cut') return { phase: 'off', count: null, before: state.count };
	}
	return state;
}

export type IntegerWidth = 8 | 16;

export function integerView(value: number | undefined, width: IntegerWidth) {
	if (value === undefined || !Number.isInteger(value) || value < 0 || value > 65535) return null;
	const needed = value.toString(2).length;
	const fits = needed <= width;
	const rows = width === 16 || !fits ? [8, 0] : [0];
	return {
		needed, fits,
		bytes: rows.map(shift => ({
			extra: shift >= width,
			binary: byteView((value >> shift) & 255).binary,
			places: weights.map(weight => weight << shift)
		}))
	};
}
