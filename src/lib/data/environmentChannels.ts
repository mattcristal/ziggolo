import type { Component } from 'svelte';
import { formatLux } from './lightEnvironment';
import { OFFICE_LUX } from '$lib/sim/presets';

import EclipseIcon from '@lucide/svelte/icons/eclipse';
import MoonStarIcon from '@lucide/svelte/icons/moon-star';
import LampDeskIcon from '@lucide/svelte/icons/lamp-desk';
import LightbulbIcon from '@lucide/svelte/icons/lightbulb';
import CloudSunIcon from '@lucide/svelte/icons/cloud-sun';
import SunMediumIcon from '@lucide/svelte/icons/sun-medium';
import SunIcon from '@lucide/svelte/icons/sun';
import SnowflakeIcon from '@lucide/svelte/icons/snowflake';
import ThermometerSnowflakeIcon from '@lucide/svelte/icons/thermometer-snowflake';
import ThermometerIcon from '@lucide/svelte/icons/thermometer';
import ThermometerSunIcon from '@lucide/svelte/icons/thermometer-sun';
import FlameIcon from '@lucide/svelte/icons/flame';
import WindIcon from '@lucide/svelte/icons/wind';
import DropletOffIcon from '@lucide/svelte/icons/droplet-off';
import DropletIcon from '@lucide/svelte/icons/droplet';
import DropletsIcon from '@lucide/svelte/icons/droplets';
import CloudFogIcon from '@lucide/svelte/icons/cloud-fog';
import CloudLightningIcon from '@lucide/svelte/icons/cloud-lightning';
import CloudRainIcon from '@lucide/svelte/icons/cloud-rain';
import CoffeeIcon from '@lucide/svelte/icons/coffee';

export type IconComponent = Component<{ class?: string }>;

export interface ChannelState {
	id: string;
	label: string;
	shortLabel: string;
	description: string;
	targetValue: number;
	targetLabel: string;
	icon: IconComponent;
	glowHex: string;
	medallionClass: string;
	badgeClass: string;
	activeBtnClass: string;
	activeIconClass: string;
}

type ToneKey =
	| 'indigo'
	| 'violet'
	| 'sky'
	| 'cyan'
	| 'teal'
	| 'emerald'
	| 'yellow'
	| 'amber'
	| 'orange'
	| 'rose'
	| 'purple';

const TONE_STYLES: Record<
	ToneKey,
	Pick<ChannelState, 'medallionClass' | 'badgeClass' | 'activeBtnClass' | 'activeIconClass'>
> = {
	indigo: {
		medallionClass: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
		badgeClass: 'border-indigo-500/35 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
		activeBtnClass:
			'border-indigo-500/60 bg-indigo-500/12 text-foreground shadow-sm ring-1 ring-indigo-500/30',
		activeIconClass: 'text-indigo-600 dark:text-indigo-300',
	},
	violet: {
		medallionClass: 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300',
		badgeClass: 'border-violet-500/35 bg-violet-500/12 text-violet-700 dark:text-violet-300',
		activeBtnClass:
			'border-violet-500/60 bg-violet-500/12 text-foreground shadow-sm ring-1 ring-violet-500/30',
		activeIconClass: 'text-violet-600 dark:text-violet-300',
	},
	sky: {
		medallionClass: 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300',
		badgeClass: 'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
		activeBtnClass:
			'border-sky-500/60 bg-sky-500/12 text-foreground shadow-sm ring-1 ring-sky-500/30',
		activeIconClass: 'text-sky-600 dark:text-sky-300',
	},
	cyan: {
		medallionClass: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
		badgeClass: 'border-cyan-500/35 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300',
		activeBtnClass:
			'border-cyan-500/60 bg-cyan-500/12 text-foreground shadow-sm ring-1 ring-cyan-500/30',
		activeIconClass: 'text-cyan-600 dark:text-cyan-300',
	},
	teal: {
		medallionClass: 'border-teal-500/40 bg-teal-500/15 text-teal-700 dark:text-teal-300',
		badgeClass: 'border-teal-500/35 bg-teal-500/12 text-teal-700 dark:text-teal-300',
		activeBtnClass:
			'border-teal-500/60 bg-teal-500/12 text-foreground shadow-sm ring-1 ring-teal-500/30',
		activeIconClass: 'text-teal-600 dark:text-teal-300',
	},
	emerald: {
		medallionClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
		badgeClass: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
		activeBtnClass:
			'border-emerald-500/60 bg-emerald-500/12 text-foreground shadow-sm ring-1 ring-emerald-500/30',
		activeIconClass: 'text-emerald-600 dark:text-emerald-300',
	},
	yellow: {
		medallionClass: 'border-yellow-500/40 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300',
		badgeClass: 'border-yellow-500/35 bg-yellow-500/12 text-yellow-700 dark:text-yellow-300',
		activeBtnClass:
			'border-yellow-500/60 bg-yellow-500/12 text-foreground shadow-sm ring-1 ring-yellow-500/30',
		activeIconClass: 'text-yellow-600 dark:text-yellow-300',
	},
	amber: {
		medallionClass: 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300',
		badgeClass: 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300',
		activeBtnClass:
			'border-amber-500/65 bg-amber-500/12 text-foreground shadow-sm ring-1 ring-amber-500/30',
		activeIconClass: 'text-amber-600 dark:text-amber-300',
	},
	orange: {
		medallionClass: 'border-orange-500/45 bg-orange-500/15 text-orange-700 dark:text-orange-300',
		badgeClass: 'border-orange-500/40 bg-orange-500/12 text-orange-700 dark:text-orange-300',
		activeBtnClass:
			'border-orange-500/65 bg-orange-500/12 text-foreground shadow-sm ring-1 ring-orange-500/30',
		activeIconClass: 'text-orange-600 dark:text-orange-300',
	},
	rose: {
		medallionClass: 'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300',
		badgeClass: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300',
		activeBtnClass:
			'border-rose-500/65 bg-rose-500/12 text-foreground shadow-sm ring-1 ring-rose-500/30',
		activeIconClass: 'text-rose-600 dark:text-rose-300',
	},
	purple: {
		medallionClass: 'border-purple-500/40 bg-purple-500/15 text-purple-700 dark:text-purple-300',
		badgeClass: 'border-purple-500/35 bg-purple-500/12 text-purple-700 dark:text-purple-300',
		activeBtnClass:
			'border-purple-500/60 bg-purple-500/12 text-foreground shadow-sm ring-1 ring-purple-500/30',
		activeIconClass: 'text-purple-600 dark:text-purple-300',
	},
};

function makeState(
	tone: ToneKey,
	cfg: Omit<ChannelState, 'medallionClass' | 'badgeClass' | 'activeBtnClass' | 'activeIconClass'>
): ChannelState {
	return { ...cfg, ...TONE_STYLES[tone] };
}

export const LIGHT_STATES: ChannelState[] = [
	makeState('indigo', {
		id: 'pitch-dark',
		label: 'Pitch Dark',
		shortLabel: 'Pitch Dark',
		description: 'No ambient light · photodiode floor',
		targetValue: 0,
		targetLabel: formatLux(0),
		icon: EclipseIcon,
		glowHex: '#6366f1',
	}),
	makeState('violet', {
		id: 'dim-night',
		label: 'Dim / Night',
		shortLabel: 'Dim Night',
		description: 'Monitor glow or late-night desk',
		targetValue: 35,
		targetLabel: formatLux(35),
		icon: MoonStarIcon,
		glowHex: '#818cf8',
	}),
	makeState('sky', {
		id: 'indoor',
		label: 'Indoor Ambient',
		shortLabel: 'Indoor',
		description: 'Soft room or hallway illumination',
		targetValue: 180,
		targetLabel: formatLux(180),
		icon: LampDeskIcon,
		glowHex: '#38bdf8',
	}),
	makeState('emerald', {
		id: 'bright-desk',
		label: 'Bright Desk',
		shortLabel: 'Bright Desk',
		description: 'Optimal office & workbench lighting',
		targetValue: OFFICE_LUX,
		targetLabel: formatLux(OFFICE_LUX),
		icon: LightbulbIcon,
		glowHex: '#10b981',
	}),
	makeState('amber', {
		id: 'overcast',
		label: 'Overcast / Window',
		shortLabel: 'Window',
		description: 'Daylight near window or cloudy sky',
		targetValue: 3200,
		targetLabel: formatLux(3200),
		icon: CloudSunIcon,
		glowHex: '#f59e0b',
	}),
	makeState('orange', {
		id: 'direct-sun',
		label: 'Direct Sunlight',
		shortLabel: 'Direct Sun',
		description: 'High-glare solar beam on BH1750',
		targetValue: 18500,
		targetLabel: formatLux(18500),
		icon: SunIcon,
		glowHex: '#fb7185',
	}),
];

export const TEMP_STATES: ChannelState[] = [
	makeState('cyan', {
		id: 'freezing',
		label: 'Freezing',
		shortLabel: 'Freezing',
		description: 'Sub-zero / frost conditions',
		targetValue: -2,
		targetLabel: '-2 °C',
		icon: SnowflakeIcon,
		glowHex: '#38bdf8',
	}),
	makeState('sky', {
		id: 'cold',
		label: 'Cold',
		shortLabel: 'Cold',
		description: 'Chilly outdoor or unheated room',
		targetValue: 12,
		targetLabel: '12 °C',
		icon: ThermometerSnowflakeIcon,
		glowHex: '#0ea5e9',
	}),
	makeState('teal', {
		id: 'cool',
		label: 'Cool',
		shortLabel: 'Cool',
		description: 'Brisk air-conditioned lab',
		targetValue: 18,
		targetLabel: '18 °C',
		icon: WindIcon,
		glowHex: '#14b8a6',
	}),
	makeState('emerald', {
		id: 'comfortable',
		label: 'Comfortable',
		shortLabel: 'Comfy',
		description: 'Ideal room temperature (20–26 °C)',
		targetValue: 23,
		targetLabel: '23 °C',
		icon: ThermometerIcon,
		glowHex: '#10b981',
	}),
	makeState('amber', {
		id: 'warm',
		label: 'Warm',
		shortLabel: 'Warm',
		description: 'Stuffy room or near warm electronics',
		targetValue: 29,
		targetLabel: '29 °C',
		icon: ThermometerSunIcon,
		glowHex: '#f59e0b',
	}),
	makeState('rose', {
		id: 'hot',
		label: 'Hot',
		shortLabel: 'Hot',
		description: 'Thermal alert · direct heat source',
		targetValue: 40,
		targetLabel: '40 °C',
		icon: FlameIcon,
		glowHex: '#f43f5e',
	}),
];

export const HUMIDITY_STATES: ChannelState[] = [
	makeState('amber', {
		id: 'very-dry',
		label: 'Very Dry',
		shortLabel: 'Very Dry',
		description: 'Arid air · high static risk',
		targetValue: 18,
		targetLabel: '18%',
		icon: DropletOffIcon,
		glowHex: '#f59e0b',
	}),
	makeState('yellow', {
		id: 'dry',
		label: 'Dry',
		shortLabel: 'Dry',
		description: 'Crisp low-moisture indoor air',
		targetValue: 30,
		targetLabel: '30%',
		icon: WindIcon,
		glowHex: '#eab308',
	}),
	makeState('emerald', {
		id: 'comfortable',
		label: 'Comfortable',
		shortLabel: 'Comfy',
		description: 'Balanced workspace humidity (35–65%)',
		targetValue: 48,
		targetLabel: '48%',
		icon: DropletIcon,
		glowHex: '#10b981',
	}),
	makeState('sky', {
		id: 'humid',
		label: 'Humid',
		shortLabel: 'Humid',
		description: 'Damp air · noticeable moisture',
		targetValue: 74,
		targetLabel: '74%',
		icon: DropletsIcon,
		glowHex: '#0ea5e9',
	}),
	makeState('indigo', {
		id: 'steamy',
		label: 'Steamy',
		shortLabel: 'Steamy',
		description: 'Near-saturation steam or tropical mist',
		targetValue: 90,
		targetLabel: '90%',
		icon: CloudFogIcon,
		glowHex: '#6366f1',
	}),
];

export const PRESSURE_STATES: ChannelState[] = [
	makeState('rose', {
		id: 'storm',
		label: 'Storm / Low',
		shortLabel: 'Storm / Low',
		description: 'Deep low-pressure front · stormy weather',
		targetValue: 984,
		targetLabel: '984 hPa',
		icon: CloudLightningIcon,
		glowHex: '#f43f5e',
	}),
	makeState('sky', {
		id: 'unsettled',
		label: 'Unsettled',
		shortLabel: 'Unsettled',
		description: 'Falling barometer · rain or wind likely',
		targetValue: 1003,
		targetLabel: '1003 hPa',
		icon: CloudRainIcon,
		glowHex: '#38bdf8',
	}),
	makeState('emerald', {
		id: 'fair',
		label: 'Fair / Stable',
		shortLabel: 'Fair / Stable',
		description: 'Standard sea-level calm conditions',
		targetValue: 1015,
		targetLabel: '1015 hPa',
		icon: CloudSunIcon,
		glowHex: '#10b981',
	}),
	makeState('purple', {
		id: 'high',
		label: 'High Pressure',
		shortLabel: 'High Press.',
		description: 'Anticyclone · crisp & clear skies',
		targetValue: 1034,
		targetLabel: '1034 hPa',
		icon: SunMediumIcon,
		glowHex: '#a855f7',
	}),
];

export const PRESET_VISUALS: Record<string, { icon: IconComponent; iconBoxClass: string }> = {
	'sunny-desk': {
		icon: SunMediumIcon,
		iconBoxClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
	},
	'night-hack': {
		icon: MoonStarIcon,
		iconBoxClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
	},
	'coffee-steam': {
		icon: CoffeeIcon,
		iconBoxClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
	},
	'storm-front': {
		icon: CloudLightningIcon,
		iconBoxClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
	},
	'server-room': {
		icon: SnowflakeIcon,
		iconBoxClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
	},
	'direct-sun': {
		icon: SunIcon,
		iconBoxClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
	},
};

export function getLightState(lux: number): ChannelState {
	if (lux < 10) return LIGHT_STATES[0];
	if (lux < 80) return LIGHT_STATES[1];
	if (lux < 300) return LIGHT_STATES[2];
	if (lux < 1000) return LIGHT_STATES[3];
	if (lux < 10000) return LIGHT_STATES[4];
	return LIGHT_STATES[5];
}

export function getTempState(tempC: number): ChannelState {
	if (tempC < 4) return TEMP_STATES[0];
	if (tempC < 16) return TEMP_STATES[1];
	if (tempC < 20) return TEMP_STATES[2];
	if (tempC < 26) return TEMP_STATES[3];
	if (tempC < 32) return TEMP_STATES[4];
	return TEMP_STATES[5];
}

export function getHumidityState(humPct: number): ChannelState {
	if (humPct < 25) return HUMIDITY_STATES[0];
	if (humPct < 35) return HUMIDITY_STATES[1];
	if (humPct <= 65) return HUMIDITY_STATES[2];
	if (humPct <= 80) return HUMIDITY_STATES[3];
	return HUMIDITY_STATES[4];
}

export function getPressureState(pressHpa: number): ChannelState {
	if (pressHpa < 995) return PRESSURE_STATES[0];
	if (pressHpa < 1009) return PRESSURE_STATES[1];
	if (pressHpa <= 1022) return PRESSURE_STATES[2];
	return PRESSURE_STATES[3];
}
