import type { SymbolName } from '../sim/firmwareParser';
import { settingsInfo } from './editor';

export type ZigPart = [code: string, meaning: string];

const end: ZigPart = [';', 'The semicolon marks the end of this instruction.'];

export const ledParts: ZigPart[] = [
	['pins', 'These are the connections we set up on the chip.'],
	['.', 'A dot selects one part of the thing on its left.'],
	['led', 'We gave pin 7 this name because it connects to the red light.'],
	['.', 'This dot selects an action we can perform on the pin.'],
	['put', 'This function sets the electrical signal on the pin. A function is a named group of instructions.'],
	['(1)', 'The parentheses hold the input to the function. On this board, 1 turns the red light on and 0 turns it off.'],
	end
];

const types = {
	f32: 'A number that can have a fractional part, like 23.5. The chip uses 32 bits to represent it.',
	u32: 'A whole number from zero to 4,294,967,295. Here it counts milliseconds.',
	u7: 'A whole number from 0 to 127. A sensor address fits in seven bits.'
};

export function settingParts(name: SymbolName, raw: string): ZigPart[] {
	const { title, unit } = settingsInfo[name];
	const type = name === 'POLL_INTERVAL_MS' ? 'u32' : name.endsWith('_ADDR') ? 'u7' : 'f32';
	return [
		['pub', 'Short for public. Code outside this file can use this name.'],
		['const', 'This name keeps the same value while the program runs. Edit the number and run again to change it.'],
		[name, 'This is the name the program uses for the ' + title.toLowerCase() + '.'],
		[':', 'The colon introduces the type, which tells Zig what kind of value the name holds.'],
		[type, types[type]],
		['=', 'Give the name on the left the value on the right.'],
		[raw, unit ? 'The value for this setting, measured in ' + unit + '.' : 'The sensor address. The 0x prefix means the number is written in base 16.'],
		end
	];
}
