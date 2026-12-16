import { afterEach, expect, test } from 'bun:test';
import { busBytes, messageMeaning, waveform } from './i2c';
import { practiceBoard, changeCable } from './hardware';
import type { ZiggoloEngine } from '../sim/engine.svelte';

let board: ZiggoloEngine;
afterEach(() => board.destroy());

test('a light read has a 7-bit address, read bit, two replies and intentional final NACK', () => {
	board = practiceBoard();
	board.env.lux = 25;
	board.sampleEnvironment();
	const tx = board.latestCycle!.result.transactions.find(t => t.direction === 'R')!;
	const bytes = busBytes(tx);
	expect(bytes.map(b => b.value)).toEqual([0x47, 0, 30]);
	expect(bytes.map(b => b.response)).toEqual(['ACK', 'ACK', 'End read']);
	expect(messageMeaning(tx)).toContain('25 lux');
	expect(waveform(bytes[0], false).bits).toBe('010001110');
	const last = waveform(bytes[2], true);
	expect(last.bits).toBe('000111101');
	expect(last.clock.match(/h20/g)).toHaveLength(9);
	expect(last.data).toEndWith('H416 V76 H432');
});

test('weather messages select a register then switch to reading at a repeated start', () => {
	board = practiceBoard();
	const transactions = board.latestCycle!.result.transactions;
	const tx = transactions.find(t => t.direction === 'W+R')!;
	const bytes = busBytes(tx);
	expect(bytes.map(b => b.value)).toEqual([0xec, 0xf7, 0xed, ...tx.rxBytes]);
	expect(bytes[2].start).toBe('Repeated start');
	expect(bytes[1].label).toBe('Register');
	expect(bytes[3].sender).toBe('Sensor');
	expect(messageMeaning(tx)).toContain(board.latest!.temp_c + ' °C');
	const command = transactions.find(t => t.direction === 'W' && t.deviceName === 'BH1750')!;
	expect(busBytes(command).map(b => b.label)).toEqual(['Address + write', 'Command']);
});

test('failed transfers never invent a reply or claim a register was sent', () => {
	board = practiceBoard();
	changeCable(board, 'first');
	for (const tx of board.latestCycle!.result.transactions) {
		expect(tx.ack).toBeFalse();
		const bytes = busBytes(tx);
		expect(bytes).toHaveLength(1);
		expect(bytes[0].response).toBe('NACK');
		expect(waveform(bytes[0], true).bits).toEndWith('1');
		expect(messageMeaning(tx)).toContain('No successful reply');
	}
});
