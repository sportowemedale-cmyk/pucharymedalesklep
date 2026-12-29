export const collectionLabels: Record<string, string> = {
 nowosci: 'Nowości',
 bestsellery: 'Bestsellery',
 'best-price': 'Dobra cena',
}

const plurals = new Intl.PluralRules('pl-PL')
export function modelCount(count: number) {
 const form = plurals.select(count)
 return count + ' ' + (form === 'one' ? 'model' : form === 'few' ? 'modele' : 'modeli')
}
