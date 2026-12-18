import Thermometer from '@lucide/svelte/icons/thermometer';
import Droplets from '@lucide/svelte/icons/droplets';
import Gauge from '@lucide/svelte/icons/gauge';
import Sun from '@lucide/svelte/icons/sun';

export const sensors = [
	{ setting: 'tempC', field: 'temp_c', term: 'temperature', label: 'Temperature', icon: Thermometer, unit: '°C', tolerance: 0.2, color: 'var(--coral)' },
	{ setting: 'humPct', field: 'hum_pct', term: 'humidity', label: 'Relative humidity', icon: Droplets, unit: '%', tolerance: 0.7, color: 'var(--blue)' },
	{ setting: 'pressHpa', field: 'press_hpa', term: 'pressure', label: 'Air pressure', icon: Gauge, unit: 'hPa', tolerance: 0.2, color: 'var(--violet)' },
	{ setting: 'lux', field: 'lux', term: 'lux', label: 'Light', icon: Sun, unit: 'lx', tolerance: 2, color: 'var(--amber)' }
] as const;
