import { describe, expect, it, vi } from 'vitest'
import { CONTACT_FIELDS, contactBody, sendContact } from '@/lib/contact'
import indexHtml from '../../index.html?raw'

describe('contact form', () => {
	it('sends every field Netlify knows about, under the form’s name', () => {
		const body = new URLSearchParams(
			contactBody({
				topic: 'game',
				game: ' Pinochle ',
				message: ' Meld + tricks ',
				email: '',
			}),
		)
		expect(body.get('form-name')).toBe('contact')
		expect(body.get('topic')).toBe('Suggest a game')
		expect(body.get('game')).toBe('Pinochle')
		expect(body.get('message')).toBe('Meld + tricks')
		expect([...body.keys()].sort()).toEqual(['form-name', ...CONTACT_FIELDS].sort())
	})

	it('drops the game name for anything but a suggestion', () => {
		const body = new URLSearchParams(contactBody({ topic: 'bug', game: 'Uno', message: 'x' }))
		expect(body.get('game')).toBe('')
	})

	it('matches the hidden form in index.html that Netlify reads at deploy time', () => {
		const form = indexHtml.match(/<form name="contact"[\s\S]*?<\/form>/)?.[0] ?? ''
		expect(form).toContain('data-netlify="true"')
		expect(form).toContain('netlify-honeypot="bot-field"')
		const names = [...form.matchAll(/name="([^"]+)"/g)].map((m) => m[1]).slice(1)
		expect(names.sort()).toEqual([...CONTACT_FIELDS].sort())
	})

	it('says offline instead of failing when there’s no connection', async () => {
		const doFetch = vi.fn()
		expect(
			await sendContact(
				{ topic: 'question', message: 'hi' },
				{ fetch: doFetch, online: false },
			),
		).toBe('offline')
		expect(doFetch).not.toHaveBeenCalled()
		const dropped = vi.fn(async () => {
			throw new TypeError('Failed to fetch')
		})
		expect(await sendContact({ topic: 'question', message: 'hi' }, { fetch: dropped })).toBe(
			'offline',
		)
	})

	it('posts to the site and reports how it went', async () => {
		const ok = vi.fn(async () => new Response('', { status: 200 }))
		expect(await sendContact({ topic: 'question', message: 'hi' }, { fetch: ok })).toBe('sent')
		expect(ok).toHaveBeenCalledWith('/', expect.objectContaining({ method: 'POST' }))
		const bad = vi.fn(async () => new Response('', { status: 404 }))
		expect(await sendContact({ topic: 'question', message: 'hi' }, { fetch: bad })).toBe(
			'failed',
		)
	})
})
