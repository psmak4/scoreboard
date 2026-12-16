import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/**
 * Following a link starts the next page at the top (or at its #section, like
 * the footer's /about#install), instead of wherever the last page was
 * scrolled to. Back and forward are left to the browser, and so are changes
 * to the query alone, like the home page's filters.
 */
const ScrollManager = () => {
	const { pathname, hash } = useLocation()
	const navigationType = useNavigationType()

	useEffect(() => {
		if (navigationType === 'POP') return
		const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
		if (target) target.scrollIntoView()
		else window.scrollTo(0, 0)
	}, [pathname, hash, navigationType])

	return null
}

export default ScrollManager
