import { expect, test } from 'bun:test';
import { glossary, isTermId, searchTerms, termIds, termParts } from './glossary';
import { HARDWARE_DOC_TOPICS } from './hardwareDocs';
import { lessons } from '../learning/lessons';
import { resolveRoute, routeHash } from '../stores/navigation';

test('every term has unique content, valid destinations and related terms', () => {
	expect(termIds.length).toBeGreaterThanOrEqual(44);
	for (const field of ['name', 'definition', 'example'] as const) {
		const values = termIds.map(id => glossary[id][field].trim());
		expect(values).not.toContain('');
		expect(new Set(values).size).toBe(termIds.length);
	}
	for (const id of termIds) {
		const entry = glossary[id];
		expect(entry.related.length).toBeGreaterThan(0);
		expect(entry.related).not.toContain(id);
		expect(entry.related.every(isTermId)).toBe(true);
		expect(entry.guide || entry.lesson).toBeTruthy();
		if (entry.guide) expect(HARDWARE_DOC_TOPICS.some(t => t.id === entry.guide)).toBe(true);
		if (entry.lesson) {
			expect(lessons.some(l => l.id === entry.lesson)).toBe(true);
			expect(resolveRoute('#learn/' + entry.lesson)).toEqual({ view: 'learn', lesson: entry.lesson });
		}
		const route = { view: 'reference', term: id } as const;
		expect(resolveRoute(routeHash(route))).toEqual(route);
	}
	expect(isTermId('constructor')).toBe(false);
	expect(resolveRoute('#reference/invalid')).toEqual({ view: 'welcome' });
	expect(resolveRoute('#learn/invalid')).toEqual({ view: 'welcome' });
});

test('search resolves aliases, abbreviations, and combined filters in alphabetical order', () => {
	expect(searchTerms(' mCu ')).toEqual(['microcontroller']);
	expect(searchTerms('I²C')).toContain('i2c');
	expect(searchTerms('light emitting')).toEqual(['led']);
	expect(searchTerms('', 'Measurements', 'T')).toEqual(['telemetry', 'temperature']);
	expect(searchTerms('watts', 'Hardware')).toEqual([]);
});

test('only the first selected whole words become terms and surrounding text stays literal', () => {
	const text = '<i>LED</i> LED LUX_DARK_THRESHOLD 80 lux. I2C address';
	const parts = termParts(text, { led: 'LED', lux: 'lux', address: 'I2C address', i2c: 'I2C' });
	expect(parts.map(p => p.text).join('')).toBe(text);
	expect(parts.filter(p => p.id).map(p => p.id)).toEqual(['led', 'lux', 'address']);
	expect(termParts('MicroZig', { zig: 'Zig' }).some(p => p.id)).toBe(false);
});

test('each lesson highlights only the terms selected by its author', () => {
	for (const lesson of lessons) {
		expect(lesson.steps[0].terms).toBeDefined();
		for (const step of lesson.steps) {
			const terms = step.terms ?? {};
			const parts = termParts(step.text, terms);
			expect(Object.keys(terms).sort()).toEqual(parts.flatMap(part => part.id ?? []).sort());
			expect(parts.map(part => part.text).join('')).toBe(step.text);
		}
	}
});
