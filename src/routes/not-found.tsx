import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

const NotFoundPage = () => {
  return (
    <section className="space-y-4">
      <h1 className="font-heading text-3xl font-semibold">Page not found</h1>
      <Button nativeButton={false} render={<Link to="/" />}>Go home</Button>
    </section>
  )
}

export default NotFoundPage
