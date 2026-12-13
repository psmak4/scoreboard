import { Button } from '@/components/ui/button'
import { useCounterStore } from '@/stores/counter-store'
import { Link } from 'react-router'

const HomePage = () => {
	const count = useCounterStore((state) => state.count)
	const increment = useCounterStore((state) => state.increment)
	const decrement = useCounterStore((state) => state.decrement)
	const reset = useCounterStore((state) => state.reset)

	return (
		<section className="space-y-6">
			<h1 className="font-heading text-3xl font-semibold">Home</h1>

			<Link to={'/nertz'}>Nertz</Link>

			<p className="text-muted-foreground">
				Count is held in a Zustand store, so it survives navigating between routes.
			</p>
			<p className="text-5xl font-semibold tabular-nums">{count}</p>
			<div className="flex gap-2">
				<Button variant="outline" onClick={decrement}>
					−
				</Button>
				<Button onClick={increment}>+</Button>
				<Button variant="ghost" onClick={reset}>
					Reset
				</Button>
			</div>
		</section>
	)
}

export default HomePage
