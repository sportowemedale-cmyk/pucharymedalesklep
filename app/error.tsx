'use client'
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="wrap pmSection"><h1>Nie udało się otworzyć strony</h1><p>Spróbuj ponownie lub zadzwoń do pracowni pod numer 667 281 723.</p><button className="pmBtn" onClick={()=>reset()}>Spróbuj ponownie</button></main>}
