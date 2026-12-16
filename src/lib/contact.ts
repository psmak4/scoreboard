/**
 * The contact form, sent to Netlify Forms. Netlify learns the form's fields
 * from the hidden copy in index.html at deploy time, so keep the two in step.
 */
export const CONTACT_FORM_NAME = 'contact'

/** Every field the form can send (the honeypot included). */
export const CONTACT_FIELDS = ['topic', 'game', 'message', 'email', 'bot-field'] as const

export type ContactTopic = 'game' | 'bug' | 'question'

export const CONTACT_TOPICS: readonly {
	id: ContactTopic
	label: string
	/** What the message box asks for. */
	prompt: string
	placeholder: string
}[] = [
	{
		id: 'game',
		label: 'Suggest a game',
		prompt: 'How is it scored?',
		placeholder: 'How points add up, who wins, any house rules you play by…',
	},
	{
		id: 'bug',
		label: 'Report a bug',
		prompt: 'What happened?',
		placeholder: 'Which game, what you tapped, and what went wrong…',
	},
	{
		id: 'question',
		label: 'Ask a question',
		prompt: 'Your question',
		placeholder: 'Ask away…',
	},
]

export const isContactTopic = (value: string | null): value is ContactTopic =>
	CONTACT_TOPICS.some((t) => t.id === value)

/** Where to send someone to suggest a game. */
export const SUGGEST_GAME_PATH = '/contact?topic=game'

export type ContactMessage = {
	topic: ContactTopic
	game?: string
	message: string
	email?: string
	/** The honeypot: hidden from people, so anything in it means a bot filled the form. */
	botField?: string
}

/** The urlencoded body Netlify Forms expects, named fields and all. */
export const contactBody = ({ topic, game, message, email, botField }: ContactMessage) => {
	const fields: Record<(typeof CONTACT_FIELDS)[number] | 'form-name', string> = {
		'form-name': CONTACT_FORM_NAME,
		topic: CONTACT_TOPICS.find((t) => t.id === topic)?.label ?? topic,
		game: topic === 'game' ? (game ?? '').trim() : '',
		message: message.trim(),
		email: (email ?? '').trim(),
		'bot-field': botField ?? '',
	}
	return new URLSearchParams(fields).toString()
}

export type SendResult = 'sent' | 'offline' | 'failed'

/** Posts the message to Netlify Forms (any page path works; it's caught before the app). */
export const sendContact = async (
	message: ContactMessage,
	{ fetch: doFetch = fetch, online = true }: { fetch?: typeof fetch; online?: boolean } = {},
): Promise<SendResult> => {
	if (!online) return 'offline'
	try {
		const response = await doFetch('/', {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: contactBody(message),
		})
		return response.ok ? 'sent' : 'failed'
	} catch {
		// A dropped connection looks just like being offline.
		return 'offline'
	}
}
