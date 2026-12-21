import { onboarding } from '../stores/onboarding.svelte';
import { overview, restore } from './progress';
import { readProgress } from './progressStorage';

export { saveProgress } from './progressStorage';

export function loadProgress() {
	return restore(readProgress(), onboarding.stepIndex, onboarding.completed);
}

export function nextLesson() {
	const { returning, next } = overview(loadProgress());
	return returning ? next?.id : undefined;
}
