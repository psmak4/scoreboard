import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

const NotFoundPage = () => {
	return (
		<section className="flex flex-col items-start gap-4">
			<p className="animate-wiggle font-heading text-7xl">404</p>
			<h1 className="text-4xl">That card isn't in the deck</h1>
			<Button size="lg" nativeButton={false} render={<Link to="/" />}>
				Back to the games
			</Button>
		</section>
	)
}

export default NotFoundPage
