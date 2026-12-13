const AboutPage = () => {
	return (
		<section className="pop max-w-xl space-y-3 rounded-3xl bg-white p-6">
			<h1 className="text-4xl">About</h1>
			<p className="text-lg font-semibold">
				Scoreboard keeps score for card games at the table. Everything stays on this device,
				so there's nothing to sign up for.
			</p>
			<p className="text-muted-foreground">
				Built with Vite, React, React Router, Tailwind CSS, shadcn/ui and Zustand.
			</p>
		</section>
	)
}

export default AboutPage
