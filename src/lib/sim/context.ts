import { getContext, setContext } from 'svelte';
import { engine, type ZiggoloEngine } from './engine.svelte';

const key = Symbol('simulation');
export const provideEngine = (value: ZiggoloEngine) => setContext(key, value);
export const useEngine = () => getContext<ZiggoloEngine | undefined>(key) ?? engine;
