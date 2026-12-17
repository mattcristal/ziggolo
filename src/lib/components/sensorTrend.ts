type Reading = number | null;

// Compare up to six consecutive readings. Ignore small changes within the
// simulator's normal sensor noise, including proportional noise in bright light.
export function sensorTrend(values: Reading[], tolerance: number, relative = 0) {
	const last = values.at(-1);
	if (last == null || !Number.isFinite(last)) return null;
	let first = last;
	let count = 1;
	for (let i = values.length - 2; i >= 0 && count < 6; i--) {
		const value = values[i];
		if (value == null || !Number.isFinite(value)) break;
		first = value;
		count++;
	}
	if (count < 3) return null;
	const change = last - first;
	if (Math.abs(change) <= Math.max(tolerance, Math.abs(first) * relative)) return 'Stable';
	return change > 0 ? 'Rising' : 'Falling';
}
