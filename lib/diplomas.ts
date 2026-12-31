export const diplomaId='dyplom-drewniany'
export const caseId='etui-na-dyplom'

// Retail prices in grosze. casePrice applies to the case purchased separately.
export const diplomaSizes=[
 {sku:'EX152',caseCode:'BTY1608',height:'20',width:'15',price:6500,casePrice:9900,sourceSku:'HG2552/G'},
 {sku:'EX153',caseCode:'BTY1709',height:'23',width:'18',price:7500,casePrice:11900,sourceSku:'HG2553/G'},
 {sku:'EX154',caseCode:'BTY1810',height:'25,5',width:'20',price:9500,casePrice:13900,sourceSku:'HG2554/G'},
 {sku:'EX155',caseCode:'BTY1912',height:'30,5',width:'23',price:11500,casePrice:15900,sourceSku:'HG2555/G'}
].map(size=>({...size,casePrice:Math.round(size.casePrice*1.25),dimensions:size.height+' × '+size.width+' cm'}))
export const caseColors=[
 {value:'BL',label:'Niebieskie',color:'niebieski'},
 {value:'GN',label:'Zielone',color:'zielony'},
 {value:'RR',label:'Czerwone',color:'czerwony'}
]

export function caseSku(sku:string,color:string){
 const size=diplomaSizes.find(s=>s.sku===sku)
 return size&&caseColors.some(c=>c.value===color)?size.caseCode+'/'+color:''
}
