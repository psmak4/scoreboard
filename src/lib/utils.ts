export { cn } from 'cn'

/**
 * A number typed into a form field. Blank is NaN rather than the 0 that
 * `Number('')` gives, so the store's checks reject it with a message instead
 * of saving a zero nobody typed.
 */
export const parseNumberInput = (value: string) => (value.trim() === '' ? NaN : Number(value))
