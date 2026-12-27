'use client'
import {useState,useEffect} from 'react'
import {useCart} from './Shop'
import type {CardData} from '../lib/common'
import {Photo} from './Photo'
export function SetBuilder(){
 const {add}=useCart(),[count,set]=useState(3),[cats,change]=useState(1),[list,fill]=useState<CardData[]>([])
 useEffect(()=>{fetch('/api/products?ids=2100,mmc30050,hg15').then(r=>r.json()).then(r=>fill(r.products))},[])
 return <main className="wrap pmSection info"><h1>Skompletuj zestaw nagród</h1><p>Wybierz liczbę kategorii i nagradzanych miejsc w każdej z nich.</p>
 <label>Kategorie <input className="pmInput" type="number" min="1" max="99" value={cats} onChange={e=>change(Math.max(1,Math.min(99,+e.target.value)))}/></label>
 <label> Miejsca <input className="pmInput" type="number" min="1" max="99" value={count} onChange={e=>set(Math.max(1,Math.min(99,+e.target.value)))}/></label>
 {list.map(i=><p key={i.id}><Photo width={80} alt="" src={i.image}/> {i.name} · {i.sku} × {count*cats}</p>)}<p>Ceny i dostępność wymagają potwierdzenia.</p>
 <button className="pmBtn" disabled={!list.length} onClick={()=>add(list.map(i=>({id:i.id,sku:i.sku,qty:Math.round(count*cats),price:i.price})))}>Dodaj zestaw do koszyka</button></main>
}
