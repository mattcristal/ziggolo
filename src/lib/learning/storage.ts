import { onboarding } from '../stores/onboarding.svelte';
import { key, restore, type Progress } from './progress';

// Learn routes remount their workspace. Keep a session copy if browser storage fails.
let fallback: string | undefined;

export function loadProgress() {
	let raw: string | null = fallback ?? null;
	if (!fallback) {
		try { raw = localStorage.getItem(key); } catch { /* Storage is blocked. */ }
	}
	return restore(raw, onboarding.stepIndex, onboarding.completed);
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
