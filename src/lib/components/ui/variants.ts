import { createTV } from 'tailwind-variants/lite';
import { cn } from '$lib/utils.js';

export type { VariantProps } from 'tailwind-variants/lite';

// Reuse the same class merger for variant helpers and component overrides.
export const tv = createTV({ twMerge: cn });
