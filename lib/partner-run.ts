import {getAdminState,allProducts,updateCatalog,StoreError} from './store'
import {fetchPartner} from './partner-ftp'
import {reconcile} from './partner-sync'

export async function syncPartner(expected?:number){
 const state=await getAdminState()
 if(expected!=null&&state.revision!==expected)throw new StoreError('Odśwież panel przed synchronizacją.',409)
 let step='pobieranie plików'
 try{
  const feed=await fetchPartner()
  step='kontrola danych'
  const products=allProducts(state)
  return await updateCatalog(state.revision,s=>{
   const r=reconcile(s,products,feed)
   step='zapis'
   return {message:'Dostawca · '+r.count+' wariantów, nowe '+r.added+', zmienione ceny '+r.changed+', zablokowane '+r.locked+', pozycje magazynowe bez karty '+r.unmatched,result:r}
  })
 }catch(e){
  if(e instanceof StoreError)throw e
  const message='Synchronizacja wstrzymana ('+step+'). Zachowano poprzednią ofertę.'
  await updateCatalog(state.revision,()=>({result:null,message})).catch(()=>{})
  throw new StoreError(message,502)
 }
}
