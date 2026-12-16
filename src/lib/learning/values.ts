import { byteView } from './memory';

export const numberTypes = ['u8', 'i8', 'u16', 'i16', 'u32', 'f32'] as const;
export type NumberType = typeof numberTypes[number];

// Model just the numeric payload, without struct padding or optional tags.
export function encodeNumber(value: number | undefined, type: NumberType) {
	if (value === undefined || !Number.isFinite(value)) return { error: 'Enter a finite number.' } as const;
	const width = Number(type.slice(1));
	const signed = type.startsWith('i');
	const min = signed ? -(2 ** (width - 1)) : 0;
	const max = 2 ** (width - Number(signed)) - 1;
	const data = new DataView(new ArrayBuffer(4));
	if (type === 'f32') {
		if (!Number.isFinite(Math.fround(value))) return { error: 'This number is too large for a finite f32.' } as const;
		data.setFloat32(0, value, true);
	} else {
		if (!Number.isInteger(value)) return { error: 'An integer holds whole numbers. Try f32 for a fraction.' } as const;
		if (value < min || value > max) return { error: type + ' holds ' + min + ' through ' + max + '. ' +
			(value < 0 && !signed ? 'Choose a signed type for negative numbers.' : 'This value is out of range. Try a wider type to avoid overflow.') } as const;
		data.setUint32(0, value, true);
	}
	const bytes = Array.from(new Uint8Array(data.buffer, 0, width / 8), byteView);
	return { type, value, stored: type === 'f32' ? data.getFloat32(0, true) : value, bytes };
}
