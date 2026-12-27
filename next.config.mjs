const headers=[
 ['X-Content-Type-Options','nosniff'],['X-Frame-Options','DENY'],['Referrer-Policy','no-referrer'],['Permissions-Policy','camera=(), microphone=(), geolocation=()'],
 ['Content-Security-Policy',"base-uri 'self'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; img-src 'self' https: blob: data:; connect-src 'self' https://b.assecobs.com; font-src 'self' data:"],
 ...(process.env.PUBLIC_INDEX==='yes'?[]:[['X-Robots-Tag','noindex, nofollow']])
].map(([key,value])=>({key,value}))
export default {poweredByHeader:false,experimental:{cpus:3},async headers(){return [{source:'/:path*',headers}]}}
