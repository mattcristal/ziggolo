import type { Component } from 'svelte';
import type { HardwareDocTopicId } from './hardwareDocs';

import CpuIcon from '@lucide/svelte/icons/cpu';
import SunIcon from '@lucide/svelte/icons/sun';
import ThermometerIcon from '@lucide/svelte/icons/thermometer';
import CableIcon from '@lucide/svelte/icons/cable';
import SparklesIcon from '@lucide/svelte/icons/sparkles';
import UsbIcon from '@lucide/svelte/icons/usb';
import PowerIcon from '@lucide/svelte/icons/power';
import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
import ZapIcon from '@lucide/svelte/icons/zap';
import BatteryChargingIcon from '@lucide/svelte/icons/battery-charging';
import RocketIcon from '@lucide/svelte/icons/rocket';
import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right';
import GaugeIcon from '@lucide/svelte/icons/gauge';
import ActivityIcon from '@lucide/svelte/icons/activity';

export type HardwareIconComponent = Component<{ class?: string }>;

export interface HardwareIconMeta {
	icon: HardwareIconComponent;
	colorClass: string;
}

export const HARDWARE_TOPIC_ICONS: Record<HardwareDocTopicId, HardwareIconMeta> = {
	rp2350: { icon: CpuIcon, colorClass: 'text-amber-600 dark:text-amber-400' },
	bh1750: { icon: SunIcon, colorClass: 'text-yellow-600 dark:text-yellow-400' },
	bme280: { icon: ThermometerIcon, colorClass: 'text-emerald-600 dark:text-emerald-400' },
	i2c: { icon: CableIcon, colorClass: 'text-sky-600 dark:text-sky-400' },
	gpio: { icon: SparklesIcon, colorClass: 'text-rose-600 dark:text-rose-400' },
	usb_hstx: { icon: UsbIcon, colorClass: 'text-purple-600 dark:text-purple-400' },
};

export type HoverIconKey =
	| 'cpu'
	| 'sun'
	| 'thermometer'
	| 'cable'
	| 'sparkles'
	| 'usb'
	| 'power'
	| 'reset'
	| 'jumper'
	| 'zap'
	| 'battery'
	| 'spi'
	| 'uart'
	| 'adc'
	| 'gpio';

export const HOVER_ICONS: Record<HoverIconKey, HardwareIconMeta> = {
	cpu: HARDWARE_TOPIC_ICONS.rp2350,
	sun: HARDWARE_TOPIC_ICONS.bh1750,
	thermometer: HARDWARE_TOPIC_ICONS.bme280,
	cable: HARDWARE_TOPIC_ICONS.i2c,
	sparkles: HARDWARE_TOPIC_ICONS.gpio,
	usb: HARDWARE_TOPIC_ICONS.usb_hstx,
	power: { icon: PowerIcon, colorClass: 'text-amber-600 dark:text-amber-400' },
	reset: { icon: RotateCcwIcon, colorClass: 'text-rose-600 dark:text-rose-400' },
	jumper: { icon: SlidersHorizontalIcon, colorClass: 'text-amber-600 dark:text-amber-400' },
	zap: { icon: ZapIcon, colorClass: 'text-rose-600 dark:text-rose-400' },
	battery: { icon: BatteryChargingIcon, colorClass: 'text-amber-600 dark:text-amber-400' },
	spi: { icon: RocketIcon, colorClass: 'text-violet-600 dark:text-violet-400' },
	uart: { icon: ArrowLeftRightIcon, colorClass: 'text-teal-600 dark:text-teal-400' },
	adc: { icon: GaugeIcon, colorClass: 'text-emerald-600 dark:text-emerald-400' },
	gpio: { icon: ActivityIcon, colorClass: 'text-amber-600 dark:text-amber-400' },
};
