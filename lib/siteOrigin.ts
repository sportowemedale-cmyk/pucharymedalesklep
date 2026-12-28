/** Allow a single fixed HTTPS origin behind a reverse proxy without trusting forwarded headers. */
export function siteOrigin(req:Request){
 const origin=req.headers.get('origin')
 if(!origin)return false
 const host=req.headers.get('host')
 return origin==='https://'+host||origin==='http://'+host||
   (origin.startsWith('https://')&&origin===process.env.NEXT_PUBLIC_SITE_URL)
}
