import { NextRequest, NextResponse } from 'next/server'

function firstMatch(html: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match?.[1]) return match[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim()
  }
  return ''
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url')
  if (!rawUrl) return NextResponse.json({ error: 'URL is required' }, { status: 400 })

  let url: URL
  try {
    url = new URL(rawUrl)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid protocol')
  } catch {
    return NextResponse.json({ error: 'Use a valid HTTP or HTTPS URL' }, { status: 400 })
  }

  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'Linkspace Bookmarklet/1.0' }, signal: AbortSignal.timeout(8000) })
    const html = await response.text()
    const title = firstMatch(html, [/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i, /<title[^>]*>([^<]*)<\/title>/i])
    const image = firstMatch(html, [/<meta[^>]+property=["']og:image:[^"']*["'][^>]+content=["']([^"']*)["']/i, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i, /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']*)["']/i])
    return NextResponse.json({ url: url.toString(), name: title || url.hostname.replace(/^www\./, ''), preview: image ? new URL(image, url).toString() : '' })
  } catch {
    return NextResponse.json({ url: url.toString(), name: url.hostname.replace(/^www\./, ''), preview: '' })
  }
}

export const dynamic = 'force-dynamic'
