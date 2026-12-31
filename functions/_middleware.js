// Canonical host & crawler hygiene middleware for Cloudflare Pages
// 1. Permanently 301-redirects `*.pages.dev` & `www.premfoundation.co.in` page visits to canonical `https://premfoundation.co.in`
// 2. Adds `X-Robots-Tag: noindex, nofollow` on any non-production preview/pages.dev response (e.g. API/static) so crawlers never duplicate-index.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();
  const isPagesDev = host === 'premfoundation.pages.dev' || host.endsWith('.premfoundation.pages.dev');
  const isWww = host === 'www.premfoundation.co.in';

  if ((isPagesDev || isWww) && context.request.method === 'GET' && !url.pathname.startsWith('/api/')) {
    const dest = `https://premfoundation.co.in${url.pathname}${url.search}`;
    return new Response(null, {
      status: 301,
      headers: {
        Location: dest,
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'public, max-age=3600'
      }
    });
  }

  const res = await context.next();
  if (isPagesDev) {
    const headers = new Headers(res.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
  return res;
}
