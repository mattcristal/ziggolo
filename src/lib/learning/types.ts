import type { TermId } from '../data/glossary';

export const phases = ['Learn', 'Predict', 'Experiment', 'Observe', 'Understand', 'Apply'] as const;
export type Phase = typeof phases[number];
export type Goal = 'power' | 'dark' | 'bright' | 'pressure' | 'tropical' | 'messages'
	| 'edit' | 'office' | 'rise' | 'missing' | 'repair' | 'configure' | 'night' | 'heat'
	| 'station' | 'lamp' | 'daylight' | 'warning' | 'normal' | 'hot' | 'inspect';
export type Panel = 'timing' | 'trace' | 'lamp' | 'thermometer' | 'board' | 'light' | 'weather' | 'bus' | 'editor' | 'chart' | 'room' | 'dashboard';
export interface Question {
	choices: string[];
	answer: number;
	feedback: string;
}
export interface Step {
	lab?: import('./labs').Lab;
	success?: string;
	phase: Phase;
	text: string;
	terms?: Partial<Record<TermId, string>>;
	panel?: Panel;
	goal?: Goal;
	question?: Question;
	hint?: string;
}
export interface Setup {
	power: boolean;
	light: boolean;
	weather: boolean;
}
export interface Lesson {
	id: string;
	title: string;
	description: string;
	objectives: string[];
	minutes: number;
	prerequisites: string[];
	setup: Setup;
	steps: Step[];
	summary: string;
	example?: string;
	next?: string;
	project?: {
		components: string;
		extension: string;
	};
}
