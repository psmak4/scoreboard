/**
 * The SCOREBOARD logo: each letter on its own tile, cycling through the Game
 * Night Pop palette with a little tilt so the word looks like a row of tossed
 * game pieces. Shared by the header logo and the sharing images.
 */
export const LOGO_WORDS = [
	[
		{ letter: 'S', color: 'tomato', tilt: -8 },
		{ letter: 'C', color: 'sun', tilt: 4 },
		{ letter: 'O', color: 'sky', tilt: -3 },
		{ letter: 'R', color: 'mint', tilt: 6 },
		{ letter: 'E', color: 'grape', tilt: -5 },
	],
	[
		{ letter: 'B', color: 'tangerine', tilt: 3 },
		{ letter: 'O', color: 'bubblegum', tilt: -6 },
		{ letter: 'A', color: 'sun', tilt: 5 },
		{ letter: 'R', color: 'sky', tilt: -4 },
		{ letter: 'D', color: 'mint', tilt: 7 },
	],
] as const
