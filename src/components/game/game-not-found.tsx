import BackLink from '@/components/game/back-link'

/** Shown on a game page whose game isn't saved on this device. */
const GameNotFound = ({ backTo }: { backTo: string }) => (
	<section className="space-y-4">
		<BackLink to={backTo} keepAwake={false} />
		<div className="pop rounded-3xl bg-white p-6">
			<h1 className="text-3xl">Game not found</h1>
			<p className="mt-1 font-bold text-muted-foreground">
				It may have been deleted on this device.
			</p>
		</div>
	</section>
)

export default GameNotFound
