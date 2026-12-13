/**
 * The stores save to localStorage, which Node doesn't have. This in-memory
 * stand-in lets tests run them, and check what they write, without a browser.
 */
class MemoryStorage implements Storage {
	#items = new Map<string, string>()

	get length() {
		return this.#items.size
	}

	clear() {
		this.#items.clear()
	}

	getItem(key: string) {
		return this.#items.get(key) ?? null
	}

	key(index: number) {
		return [...this.#items.keys()][index] ?? null
	}

	removeItem(key: string) {
		this.#items.delete(key)
	}

	setItem(key: string, value: string) {
		this.#items.set(key, String(value))
	}
}

Object.defineProperty(globalThis, 'localStorage', {
	value: new MemoryStorage(),
	configurable: true,
})
