import { RuleList } from '@/components/game/landing/rules-card'
import type { Question, RulesSection } from '@/lib/how-to-play'

/** One card of a written guide: paragraphs, steps, bullets, a table, then notes. */
export const GuideSection = ({ section, color }: { section: RulesSection; color: string }) => (
	<section
		id={section.id}
		className="pop scroll-mt-4 space-y-3 rounded-3xl bg-card p-5 sm:p-6"
		aria-labelledby={`${section.id}-heading`}
	>
		<h2 id={`${section.id}-heading`} className="text-3xl">
			{section.title}
		</h2>
		{section.paragraphs?.map((paragraph) => (
			<p key={paragraph} className="text-lg leading-relaxed font-semibold">
				{paragraph}
			</p>
		))}
		{section.steps && (
			<ol className="space-y-2.5">
				{section.steps.map((step, i) => (
					<li key={step} className="flex gap-3 font-bold">
						<span
							aria-hidden="true"
							className="grid size-7 shrink-0 place-items-center rounded-lg border-2 border-ink font-heading text-base text-ink"
							style={{ background: color }}
						>
							{i + 1}
						</span>
						<span className="pt-0.5">{step}</span>
					</li>
				))}
			</ol>
		)}
		{section.bullets && <RuleList rules={section.bullets} dot={color} />}
		{section.table && (
			<div className="overflow-hidden rounded-xl border-3 border-ink">
				<table className="w-full text-left font-bold">
					<thead style={{ background: color }} className="text-ink">
						<tr>
							{section.table.columns.map((column) => (
								<th
									key={column}
									scope="col"
									className="px-3 py-2 font-heading font-normal tracking-wide"
								>
									{column}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{section.table.rows.map(([label, value]) => (
							<tr key={label} className="border-t-2 border-foreground/15">
								<th scope="row" className="px-3 py-2 font-bold">
									{label}
								</th>
								<td className="px-3 py-2 font-extrabold">{value}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		)}
		{section.notes?.map((note) => (
			<p key={note} className="text-lg leading-relaxed font-semibold">
				{note}
			</p>
		))}
	</section>
)

/** Questions and their answers, under "Common questions". */
export const CommonQuestions = ({ faq }: { faq: Question[] }) => (
	<section
		id="questions"
		className="pop scroll-mt-4 space-y-4 rounded-3xl bg-card p-5 sm:p-6"
		aria-labelledby="questions-heading"
	>
		<h2 id="questions-heading" className="text-3xl">
			Common questions
		</h2>
		<dl className="space-y-4">
			{faq.map(({ question, answer }) => (
				<div key={question}>
					<dt className="font-heading text-xl tracking-wide">{question}</dt>
					<dd className="mt-1 text-lg leading-relaxed font-semibold">{answer}</dd>
				</div>
			))}
		</dl>
	</section>
)
