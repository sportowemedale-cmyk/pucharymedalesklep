export default function Loading(){
 return <div className="wrap pmSection" role="status"><p>Ładowanie…</p><div className="cards" aria-hidden>{[1,2,3,4].map(n=><div key={n} className="cardPhoto"/>)}</div></div>
}
