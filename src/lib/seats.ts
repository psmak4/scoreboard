/** How many players a game seats, for starting it from a group. */
export type GameSeats = {
	min: number
	max?: number
	/** How the picked order is used, like Spades partners. */
	hint?: string
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** What's wrong with seating `count` players, or null when it's fine. */
export const seatProblem = (count: number, gameName: string, seats?: GameSeats) => {
	const min = Math.max(1, seats?.min ?? 1)
	const max = seats?.max
	if (min === max && count !== min) return `${gameName} needs exactly ${min} players.`
	if (count < min) return `${gameName} needs at least ${plural(min, 'player')}.`
	if (max !== undefined && count > max)
		return `${gameName} seats at most ${plural(max, 'player')}.`
	return null
}
