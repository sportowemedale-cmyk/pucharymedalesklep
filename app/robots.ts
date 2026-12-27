import type {MetadataRoute} from 'next'
import {SITE} from '../lib/common'
export default function robots():MetadataRoute.Robots{
 const enabled=process.env.PUBLIC_INDEX==='yes'
 return {rules:{userAgent:'*',disallow:enabled?['/api/','/admin','/konto','/zamowienie','/koszyk','/ulubione']:['/']},sitemap:enabled?SITE+'/sitemap.xml':undefined}
}
