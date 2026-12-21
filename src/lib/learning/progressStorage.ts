import { onboarding } from '../stores/onboarding.svelte';
import type { Progress } from './progress';

const key = 'ziggolo:learning';
// Learn routes remount their workspace. Keep a session copy if browser storage fails.
let fallback: string | undefined;

export function readProgress() {
	if (fallback) return fallback;
	try { return localStorage.getItem(key); } catch { return null; }
}

export function saveProgress(progress: Progress) {
	const raw = JSON.stringify(progress);
	try {
		localStorage.setItem(key, raw);
		fallback = undefined;
		return true;
	} catch {
		fallback = raw;
		return false;
	}
}

export function hasSavedProgress() {
	return !!readProgress() || onboarding.stepIndex > 0 || onboarding.completed;
}
