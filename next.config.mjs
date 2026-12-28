const headers=[
 ['X-Content-Type-Options','nosniff'],['X-Frame-Options','DENY'],['Referrer-Policy','no-referrer'],['Permissions-Policy','camera=(), microphone=(), geolocation=()'],
 ['Content-Security-Policy',"base-uri 'self'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; img-src 'self' https: blob: data:; connect-src 'self' https://b.assecobs.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com; font-src 'self' data:"],
 ...(process.env.PUBLIC_INDEX==='yes'?[]:[['X-Robots-Tag','noindex, nofollow']])
].map(([key,value])=>({key,value}))
const media=process.env.PRODUCT_MEDIA_ORIGIN
if(media&&(!media.startsWith('https://')||new URL(media).origin!==media))throw Error('PRODUCT_MEDIA_ORIGIN musi być adresem HTTPS bez ścieżki')
export default {poweredByHeader:false,
 async rewrites(){
   return {beforeFiles:media?[{source:'/produkty/:name',destination:media+'/produkty/:name'}]:[]}
 },
 experimental:{cpus:3},async headers(){return [{source:'/:path*',headers}]}}
