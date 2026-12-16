import { boardReadings } from '../data/boardSetup';
import type { TelemetrySample } from '../sim/types';
import { journey } from './journey';

export const stages = [
	{ title: 'Try the virtual kit', time: '45 min', ids: ['board', 'light', 'weather'],
		description: 'Power the board. Make the room darker and warmer. Which numbers change?' },
	{ title: 'Change a rule with Zig', time: '30 min', ids: ['program'],
		description: 'Zig is the language we use to write instructions for the board. Change one number to control a light.' },
	{ title: 'Build your room monitor', time: '90 min', ids: ['live'],
		description: 'Wire both sensors, install the program and watch your own room’s readings arrive over USB.' },
	{ title: 'Look inside the chip', time: '45 min', ids: ['bus', 'remember'],
		description: 'Trace a message over shared wires. Cut virtual power to see what the board remembers.' },
];

export const workshopSteps = stages.flatMap(stage => stage.ids);
export const workshopLessons = workshopSteps.flatMap(id => journey.filter(item => item.id === id));

export function nextWorkshopStep(id: string): string | undefined {
	const index = workshopSteps.indexOf(id);
	return index < 0 ? undefined : workshopSteps[index + 1];
}

// Require two complete reports in the current stream. A port can open even with no sensors.
export function streaming(history: TelemetrySample[], now: number) {
	return history.length >= 2 && history.slice(-2).every(sample => {
		const reading = boardReadings(sample, now);
		return reading?.light != null && reading.weather != null && sample.hum_pct != null && sample.press_hpa != null;
	});
}
