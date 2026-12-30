export type Variant = {
 sku:string; price:number|null; // kwota w groszach
 symbol?:string; minQty?:number; qtyStep?:number; tiers?:[number,number][]
 image:string; // pełny URL https albo /ścieżka
 specs:Record<string,string>; // np. {"Wysokość [cm]":"30"}
 label:string; // np. 30 cm · złoty, lub SKU
 stock?:string; stockAt?:string; caseId?:string; title?:string; pack?:boolean; pieceGross?:number
 images?:string[]; source?:string; availability?:string; ean?:string; net?:number; vat?:number
}
export type Product = {
 family?:string[]; serviceId?:string; cover?:string
 groups?:Record<string,string[]>; order?:Record<string,number>; bestPrice?:boolean; sports?:string[]
 catalogPage?:number; catalogPages?:number[]; alsoIn?:string[]
 id:string; // slug ASCII małe litery, cyfry i myślnik, bez ukośnika
 name:string; category:string;
 subcategory:string; variants:Variant[]; // minimum 1
 description?:string; sport?:string; isNew?:boolean; bestseller?:boolean; featured?:boolean; source?:string; updated?:string
}
export type Personal = {
  method:string; text:string; names?:string[]; font:string; align:'left'|'center'|'right'
  logo?:string // obraz PNG do lokalnego podglądu, nie opuszcza przeglądarki
}
export type Artwork={id:string;name:string}
export type Line={caseSku?:string;artwork?:Artwork;id:string; sku:string; qty:number; price:number|null; note?:string; personal?:Personal}
