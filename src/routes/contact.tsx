import { CheckIcon, SendIcon, WifiOffIcon } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ContactHeroArt } from '@/components/about/art'
import PageHero from '@/components/about/page-hero'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
	CONTACT_TOPICS,
	isContactTopic,
	sendContact,
	type ContactTopic,
	type SendResult,
} from '@/lib/contact'
import { track } from '@/lib/analytics'
import { useOnline } from '@/lib/online'
import { cn } from '@/lib/utils'

const MESSAGE_LIMIT = 4000

type Status = 'idle' | 'sending' | SendResult

const OfflineNote = ({ afterTrying }: { afterTrying: boolean }) => (
	<p
		role="status"
		className="flex items-start gap-2.5 rounded-2xl border-3 border-ink bg-sun px-4 py-3 font-extrabold"
	>
		<WifiOffIcon className="mt-0.5 size-5 shrink-0" strokeWidth={3} aria-hidden="true" />
		<span>
			{afterTrying
				? 'Couldn’t send: you look to be offline. Your message is still here, so try again once you’re connected.'
				: 'You’re offline. You can write your message now and send it once you’re connected.'}
		</span>
	</p>
)

const Sent = ({ onAnother }: { onAnother: () => void }) => (
	<section
		aria-labelledby="sent-heading"
		className="pop flex flex-col items-start gap-3 rounded-3xl bg-mint p-5 sm:p-6"
		role="status"
	>
		<span
			aria-hidden="true"
			className="grid size-12 -rotate-6 place-items-center rounded-xl border-3 border-ink bg-card"
		>
			<CheckIcon className="size-7" strokeWidth={3.5} />
		</span>
		<h2 id="sent-heading" className="text-3xl">
			Got it, thanks!
		</h2>
		<p className="font-bold">
			Your message is on its way. If you left an email, you may hear back there.
		</p>
		<div className="flex flex-wrap gap-3">
			<Button variant="outline" onClick={onAnother}>
				Send another
			</Button>
			<Link to="/" className={buttonVariants({ variant: 'default' })}>
				Back to the games
			</Link>
		</div>
	</section>
)

const ContactPage = () => {
	const [params] = useSearchParams()
	const initial = params.get('topic')
	const [topic, setTopic] = useState<ContactTopic>(isContactTopic(initial) ? initial : 'game')
	const [game, setGame] = useState('')
	const [message, setMessage] = useState('')
	const [email, setEmail] = useState('')
	const [botField, setBotField] = useState('')
	const [status, setStatus] = useState<Status>('idle')
	const online = useOnline()
	const id = useId()

	const current = CONTACT_TOPICS.find((t) => t.id === topic)!

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		if (status === 'sending') return
		setStatus('sending')
		const result = await sendContact(
			{ topic, game, message, email, botField },
			{ online: navigator.onLine },
		)
		setStatus(result)
		if (result === 'sent') {
			track('contact_sent', { topic })
			setGame('')
			setMessage('')
		}
	}

	return (
		<div className="space-y-8">
			<PageHero
				title="Get in touch"
				tagline="Missing your game? Found a bug? Got a question? Send it our way."
				facts={['Game ideas', 'Bug reports', 'Questions']}
				color="var(--sky)"
				Art={ContactHeroArt}
			/>

			{status === 'sent' ? (
				<Sent onAnother={() => setStatus('idle')} />
			) : (
				<form
					name="contact"
					onSubmit={submit}
					className="pop space-y-5 rounded-3xl bg-card p-5 sm:p-6"
					aria-labelledby={`${id}-heading`}
				>
					<h2 id={`${id}-heading`} className="text-3xl">
						Send a message
					</h2>

					<fieldset className="space-y-2">
						<legend className="mb-2 font-extrabold">What’s it about?</legend>
						<div className="flex flex-wrap gap-2">
							{CONTACT_TOPICS.map((t) => (
								<label
									key={t.id}
									className={cn(
										'inline-flex cursor-pointer items-center rounded-full border-2 border-ink px-4 py-2 font-extrabold has-focus-visible:ring-4 has-focus-visible:ring-ring/60',
										topic === t.id
											? 'bg-primary text-primary-foreground'
											: 'bg-card',
									)}
								>
									<input
										type="radio"
										name="topic"
										value={t.id}
										checked={topic === t.id}
										onChange={() => setTopic(t.id)}
										className="sr-only"
									/>
									{t.label}
								</label>
							))}
						</div>
					</fieldset>

					{topic === 'game' && (
						<div className="space-y-2">
							<Label htmlFor={`${id}-game`}>Which game?</Label>
							<Input
								id={`${id}-game`}
								name="game"
								value={game}
								onChange={(e) => setGame(e.target.value)}
								placeholder="e.g. Pinochle"
								maxLength={100}
								required
								autoComplete="off"
							/>
						</div>
					)}

					<div className="space-y-2">
						<Label htmlFor={`${id}-message`}>{current.prompt}</Label>
						<textarea
							id={`${id}-message`}
							name="message"
							value={message}
							onChange={(e) => setMessage(e.target.value)}
							placeholder={current.placeholder}
							maxLength={MESSAGE_LIMIT}
							required
							rows={6}
							className="w-full min-w-0 rounded-xl border-3 border-input bg-card px-3 py-2 text-lg font-bold outline-none placeholder:text-muted-foreground focus-visible:ring-4 focus-visible:ring-ring/50"
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor={`${id}-email`}>
							Email{' '}
							<span className="font-bold text-muted-foreground">(optional)</span>
						</Label>
						<Input
							id={`${id}-email`}
							name="email"
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="Only if you’d like a reply"
							autoComplete="email"
							maxLength={200}
						/>
					</div>

					{/* The honeypot: people never see it, so only bots fill it in. */}
					<div aria-hidden="true" className="hidden">
						<label>
							Leave this empty
							<input
								name="bot-field"
								tabIndex={-1}
								autoComplete="off"
								value={botField}
								onChange={(e) => setBotField(e.target.value)}
							/>
						</label>
					</div>

					{(status === 'offline' || !online) && (
						<OfflineNote afterTrying={status === 'offline'} />
					)}
					{status === 'failed' && (
						<p
							role="alert"
							className="rounded-2xl border-3 border-ink bg-tomato px-4 py-3 font-extrabold"
						>
							Something went wrong sending that. Your message is still here, so give
							it another try in a moment.
						</p>
					)}

					<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
						<Button type="submit" size="lg" disabled={status === 'sending'}>
							<SendIcon strokeWidth={3} aria-hidden="true" />
							{status === 'sending' ? 'Sending…' : 'Send'}
						</Button>
						<p className="text-sm font-bold text-muted-foreground">
							What you send is covered by{' '}
							<Link to="/privacy" className="underline underline-offset-4">
								Privacy & terms
							</Link>
							.
						</p>
					</div>
				</form>
			)}
		</div>
	)
}

export default ContactPage
