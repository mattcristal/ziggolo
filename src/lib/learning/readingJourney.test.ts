import { expect, test } from 'bun:test';
import { changeCable, practiceBoard } from './hardware';
import { fields, reconnectPracticeUsb } from './readingJourney';

test('reconnecting USB shows only new readings, including zero and missing values', () => {
	const board = practiceBoard();
	try {
		board.env.lux = 10;
		board.sampleEnvironment();
		expect(board.latest?.lux).toBe(10);
		changeCable(board, 'second');
		board.env.lux = 0;
		reconnectPracticeUsb(board);
		expect(board.history).toHaveLength(1);
		expect(fields.map(({ key }) => board.latest?.[key])).toEqual([0, null, null, null]);
	} finally {
		board.destroy();
	}
});
