import type {Rules} from '../lib/pricing'
import type {Product} from '../types'
import type {CMS,CatalogState,InternalDraft} from '../lib/store'

export const categories=['Puchary','Medale','Statuetki','Statuetki szklane','Wstążki','Trofea','Dyplomy','Figurki','Akcesoria'] as const
export const statuses=['Nowe','Oczekuje na płatność','Oczekuje na projekt','Projekt do akceptacji','Gotowe do odbioru','Wysłane','Wycena','Oczekuje na materiały','W realizacji','Zrealizowane','Anulowane','Reklamacja']
export const production=['Nie rozpoczęto','Projekt w przygotowaniu','W personalizacji','Gotowe']
export const delivery=['Do ustalenia','Gotowe do wysyłki','Gotowe do odbioru','Wysłane','Odebrane']
export const roles=['owner','admin','orders','production','editor'] as const
export type Role=typeof roles[number]
export const areas={
  owner:['catalog','orders','cms'],admin:['catalog','orders','cms'],orders:['orders'],production:['orders'],editor:['cms']
}
export type Panel={
  rules?:Rules;lastSync?:string;stats?:{count:number;sum:number;top:[string,number][]}
  role:Role;mode:string;revision:number;draftRevision:number;feed:boolean
  count:number;variants:number;unknown:number;photosMissing:number;categories:number;archived:number
  cms:CMS;history:CatalogState['history'];audit:CatalogState['audit']
  products:Array<{product:Product;flags:CatalogState['flags'][string]}>;total:number
  drafts:Omit<InternalDraft,'owner'>[];draftCount:number;pending:number
}
