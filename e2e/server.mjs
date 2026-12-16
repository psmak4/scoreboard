// A small static server for the end-to-end tests. It serves the production
// build in dist/ the way Netlify does: real files first, then the rules in
// dist/_redirects (so /nertz gets nertz.html and /nertz/<id> falls back to it),
// and a 200 for a form POST to any page.
//
// It also has test-only switches under /__e2e/:
// - POST /__e2e/bump-sw makes sw.js come back with different bytes, which is
//   how a browser spots a new deploy and installs a waiting service worker.
// - POST /__e2e/reset puts it back.
//
// Usage: node e2e/server.mjs [port]

import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)))
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173)

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.woff2': 'font/woff2',
	'.woff': 'font/woff',
	'.webmanifest': 'application/manifest+json',
	'.json': 'application/json',
	'.xml': 'application/xml',
	'.txt': 'text/plain; charset=utf-8',
}

/** `from to status` lines from dist/_redirects; `/x/*` matches anything under /x/. */
const loadRedirects = async () => {
	const text = await readFile(join(root, '_redirects'), 'utf8')
	return text
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line && !line.startsWith('#'))
		.map((line) => {
			const [from, to, status = '301'] = line.split(/\s+/)
			return { from, to, status: Number.parseInt(status, 10) }
		})
}

const matches = (pattern, path) =>
	pattern.endsWith('/*') ? path.startsWith(pattern.slice(0, -1)) : pattern === path

/** The file in dist/ for a URL path, or undefined. */
const fileFor = async (path) => {
	const full = normalize(join(root, decodeURIComponent(path)))
	if (!full.startsWith(root)) return undefined
	try {
		const info = await stat(full)
		if (info.isFile()) return full
		if (info.isDirectory()) {
			const index = join(full, 'index.html')
			if ((await stat(index)).isFile()) return index
		}
	} catch {
		// Not there.
	}
	return undefined
}

let swVersion = 0
const redirects = await loadRedirects()

const send = async (res, file, status = 200) => {
	const type = TYPES[extname(file)] ?? 'application/octet-stream'
	const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache' }
	if (file.endsWith('sw.js') && swVersion > 0) {
		// A comment is enough to make the browser treat it as a new worker.
		const body = `${await readFile(file, 'utf8')}\n// e2e deploy ${swVersion}\n`
		res.writeHead(status, headers)
		res.end(body)
		return
	}
	res.writeHead(status, headers)
	createReadStream(file).pipe(res)
}

const server = createServer(async (req, res) => {
	try {
		const url = new URL(req.url ?? '/', 'http://localhost')
		const path = url.pathname

		if (path === '/__e2e/bump-sw') {
			swVersion += 1
			res.writeHead(200, { 'Content-Type': 'application/json' })
			res.end(JSON.stringify({ swVersion }))
			return
		}
		if (path === '/__e2e/reset') {
			swVersion = 0
			res.writeHead(200, { 'Content-Type': 'application/json' })
			res.end(JSON.stringify({ swVersion }))
			return
		}

		if (req.method === 'POST') {
			// Netlify answers a form POST to any page with a thank-you page.
			req.resume()
			req.on('end', () => {
				res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
				res.end('<p>Thank you! (e2e server)</p>')
			})
			return
		}

		const file = await fileFor(path)
		if (file) return await send(res, file)

		for (const rule of redirects) {
			if (!matches(rule.from, path)) continue
			const target = await fileFor(rule.to)
			if (rule.status === 200 && target) return await send(res, target)
			if (rule.status >= 300 && rule.status < 400) {
				res.writeHead(rule.status, { Location: rule.to })
				res.end()
				return
			}
		}

		res.writeHead(404, { 'Content-Type': 'text/plain' })
		res.end('Not found')
	} catch (error) {
		res.writeHead(500, { 'Content-Type': 'text/plain' })
		res.end(String(error))
	}
})

server.listen(port, '127.0.0.1', () => {
	console.log(`e2e server: http://127.0.0.1:${port} (serving ${root})`)
})
