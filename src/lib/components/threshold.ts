// Equality is on the bright / warm side for both firmware comparisons.
export function crossedThreshold(before: number | null | undefined, after: number | null | undefined, limit?: number) {
	return before != null && after != null && limit != null &&
		Number.isFinite(before) && Number.isFinite(after) && Number.isFinite(limit) &&
		(before < limit) !== (after < limit);
}
