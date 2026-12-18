import { BookOpenIcon, PrinterIcon } from 'lucide-react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import type { GameAbout } from '@/lib/games'

/** Rules as a list, each with a little diamond in `dot`'s color. */
export const RuleList = ({ rules, dot }: { rules: string[]; dot: string }) => (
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
const RulesCard = ({
	about,
	color,
	name,
	howToPlayTo,
	scoreSheetTo,
}: {
	about: GameAbout
	color: string
	name: string
	/** The game's full how-to-play guide, when it has one. */
	howToPlayTo?: string
	/** The game's printable score sheet, when it has one. */
	scoreSheetTo?: string
}) => (
	<section className="pop space-y-4 rounded-3xl bg-card p-5" aria-labelledby="rules-heading">
		<h2 id="rules-heading" className="text-3xl">
			How scoring works
		</h2>
		<RuleList rules={about.scoring} dot={color} />
		<h3 className="pt-1 text-xl">House rules</h3>
		<RuleList rules={about.houseRules} dot="var(--sun)" />
		{(howToPlayTo || scoreSheetTo) && (
			<div className="flex flex-wrap gap-3">
				{howToPlayTo && (
					<Link to={howToPlayTo} className={buttonVariants({ variant: 'outline' })}>
						<BookOpenIcon strokeWidth={2.5} />
						How to play {name}
					</Link>
				)}
				{scoreSheetTo && (
					<Link
						to={scoreSheetTo}
						aria-label={`Printable ${name} score sheet`}
						className={buttonVariants({ variant: 'outline' })}
					>
						<PrinterIcon strokeWidth={2.5} />
						Score sheet
					</Link>
				)}
			</div>
		)}
	</section>
)

export default RulesCard
