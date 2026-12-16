import { expect, test } from 'bun:test';
import { glossary } from './glossary';
import { parts, tour, extraRows } from './rp2350';

test('the tour visits every essential component once and detailed rows cover the rest', () => {
	expect([...tour].sort()).toEqual(['bus', 'core0', 'core1', 'flash', 'gpio', 'i2c', 'sram']);
	expect(Object.keys(parts).sort()).toEqual([...tour, ...extraRows.flat()].sort());
	for (const row of extraRows) expect(row).toHaveLength(3);
});

test('each selectable part explains its purpose, gives an example and links to real glossary terms', () => {
	expect(Object.keys(parts)).toHaveLength(16);
	for (const part of Object.values(parts)) {
		for (const text of [part.job, part.why, part.example, part.detail]) expect(text.trim()).toBeTruthy();
		expect(part.terms.length).toBeGreaterThan(0);
		for (const term of part.terms) expect(glossary[term].definition).toBeTruthy();
	}
});
