export const WIRE_OFFSETS = [-10.5, -3.5, 3.5, 10.5] as const;

export interface CableGeom {
	plugX: number;
	plugY: number;
	rotDeg: number;
	unpluggedAmt: number;
	pinOpacity: number;
	labelY: number;
	wires: string[];
}

export interface CableBurst {
	key: number;
	kind: 'plug' | 'unplug';
}

export function buildCableGeometry(
	xLeftSocket: number,
	xRightSocket: number,
	yMid: number,
	connectedProgress: number,
	pullDist: number,
	dropDist: number,
	maxAngleDeg: number
): CableGeom {
	const u = 1 - connectedProgress;
	const uPos = Math.max(0, u);
	const xStart = xLeftSocket + 6;
	const plugSeatedX = xRightSocket - 6;

	const pull = Math.min(1.14, uPos * 1.15);
	const plugX = plugSeatedX - pullDist * pull;
	const plugY = yMid + dropDist * uPos;
	const rotDeg = maxAngleDeg * u;

	const rad = (rotDeg * Math.PI) / 180;
	const cos = Math.cos(rad);
	const sin = Math.sin(rad);

	const span = Math.max(24, plugX - xStart);
	const c1Len = span * 0.44;
	const c2Len = span * 0.4;

	const wires = WIRE_OFFSETS.map((off) => {
		const sy = yMid + off;
		const ex = plugX + -6 * cos - off * sin;
		const ey = plugY + -6 * sin + off * cos;

		const c1x = xStart + c1Len;
		const c1y = sy + 10 * uPos;
		const c2x = ex - c2Len * cos;
		const c2y = ey - c2Len * sin;

		return `M ${xStart.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
	});

	return {
		plugX,
		plugY,
		rotDeg,
		unpluggedAmt: Math.min(1, uPos),
		pinOpacity: Math.min(1, Math.max(0, (uPos - 0.05) / 0.25)),
		labelY: 158 + Math.min(1.08, uPos) * 44,
		wires,
	};
}

export function activateOnKey(e: KeyboardEvent, action: () => void): void {
	if (e.key === 'Enter' || e.key === ' ') {
		e.preventDefault();
		action();
	}
}
