import type { GameAbout } from '@/lib/games'

const RuleList = ({ rules, dot }: { rules: string[]; dot: string }) => (
	<ul className="space-y-2">
		{rules.map((rule) => (
			<li key={rule} className="flex gap-2.5 font-bold">
				<span
					aria-hidden="true"
					className="mt-1.5 size-3 shrink-0 rotate-45 rounded-[3px] border-2 border-ink"
					style={{ background: dot }}
				/>
				<span>{rule}</span>
			</li>
		))}
	</ul>
)

/** "How scoring works" plus the house rules this app plays by. */
const RulesCard = ({ about, color }: { about: GameAbout; color: string }) => (
	<section className="pop space-y-4 rounded-3xl bg-white p-5" aria-labelledby="rules-heading">
		<h2 id="rules-heading" className="text-3xl">
			How scoring works
		</h2>
		<RuleList rules={about.scoring} dot={color} />
		<h3 className="pt-1 text-xl">House rules</h3>
		<RuleList rules={about.houseRules} dot="var(--sun)" />
	</section>
)

export default RulesCard
