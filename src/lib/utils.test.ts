import { describe, expect, it } from 'vitest'
import { parseNumberInput } from '@/lib/utils'

describe('parseNumberInput', () => {
	it('reads numbers and treats blank as not a number', () => {
		expect(parseNumberInput(' 42 ')).toBe(42)
		expect(parseNumberInput('-5')).toBe(-5)
		expect(parseNumberInput('')).toBeNaN()
		expect(parseNumberInput('   ')).toBeNaN()
		expect(parseNumberInput('abc')).toBeNaN()
	})
})
