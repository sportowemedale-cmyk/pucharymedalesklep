import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {ribbonPlan} from '../lib/ribbons'
import {budgetCents,buildProposals,initial,plannerIds,type Picks,type Preferences} from '../lib/setPlanner'
import {changedLines,indexProducts,total} from '../lib/shopCommon'
import type {Product} from '../types'

const data:Product[]=JSON.parse(readFileSync('catalog.json','utf8'))
const catalog=data.filter(p=>plannerIds.includes(p.id))
const index=indexProducts(catalog)
const plan=(fields:Partial<Preferences>,picks:Picks={})=>buildProposals({...initial,...fields},catalog,picks)
function proposal(fields:Partial<Preferences>){
 const result=plan(fields)
 const {q,choice,automatic,lines}=result
 assert.ok(choice&&choice===automatic&&choice.amount<=q.budget)
 assert.equal(choice.amount,total(lines))
 assert.deepEqual(changedLines(lines,index),[])
 if(q.ribbons)assert.deepEqual(ribbonPlan(lines,index),{needs:[],needsHelp:false})
 return choice.parts
}

assert.equal(budgetCents('1 234,56'),123456)
assert.equal(budgetCents('0.01'),1)
for(const budget of ['0','-1','1,234','12e3',''])assert.equal(plan({budget}).choice,undefined)
for(const people of ['0','1.5','10000',''])assert.equal(plan({people}).choice,undefined)
assert.equal(plan({event:'team',teams:'100',players:'100'}).choice,undefined)

const standard=proposal({})
assert.deepEqual(standard.map(b=>b.lines.map(l=>l.qty)),[[1,1,1],[30],[30]])
const festival=proposal({event:'festival',people:'50',recipients:'all',budget:'200'})
assert.deepEqual(festival.map(b=>[b.part,b.lines[0].qty]),[['medals',50],['ribbons',50]])
const noRibbon=proposal({recipients:'all',withRibbon:false,withInscription:true})
assert.deepEqual(noRibbon.map(b=>b.part),['medals'])
assert.equal(noRibbon[0].lines[0].personal,undefined)

// Each winning team gets one cup, each winning player a medal and a matching ribbon.
for(const teams of [1,2,3,6]){
 const podium=Math.min(teams,3)
 const [cups,medals,ribbons]=proposal({event:'team',teams:String(teams),players:'5',recipients:'winners'})
 assert.deepEqual(cups.lines.map(l=>l.qty),Array(podium).fill(1))
 assert.deepEqual(medals.items.map(v=>v.specs.Kolor),['złoty','srebrny','brązowy'].slice(0,podium))
 assert.deepEqual(medals.lines.map(l=>l.qty),Array(podium).fill(5))
 assert.equal(ribbons.lines[0].qty,podium*5)
}
const allTeams=proposal({event:'team',teams:'8',players:'7',recipients:'both'})
assert.deepEqual(allTeams.map(b=>b.lines.map(l=>l.qty)),[[1,1,1],[56],[56]])

const [podium]=proposal({recipients:'cups'})
const picks={cups:podium.id}
const signed=plan({recipients:'cups',withInscription:true,caption:'  Turniej 2027  ',budget:'2000'},picks)
assert.equal(signed.fees,3000)
assert.equal(signed.choice?.amount,podium.amount+3000)
assert.deepEqual(signed.lines.map(l=>l.personal?.text),['I miejsce\nTurniej 2027','II miejsce\nTurniej 2027','III miejsce\nTurniej 2027'])
assert.deepEqual(changedLines(signed.lines,index),[])

// An unaffordable manual selection remains visible, with a separate affordable alternative.
const limited=plan({recipients:'cups',budget:'100'},picks)
assert.equal(limited.choice?.amount,podium.amount)
assert.ok(limited.automatic&&limited.automatic.amount<=10000&&podium.amount>10000)
const insufficient=plan({budget:'0,01'})
assert.equal(insufficient.automatic,undefined)
assert.ok(insufficient.minimum&&insufficient.minimum>1)
assert.equal(insufficient.choice?.amount,insufficient.minimum)
assert.equal(plan({budget:(insufficient.minimum/100).toFixed(2)}).automatic?.amount,insufficient.minimum)

// Never offer a partial set when the only ribbon is out of stock or incompatible.
const [medal,ribbon]=festival.map(b=>structuredClone(catalog.find(p=>p.id===b.id)!))
const cfg:Preferences={...initial,event:'festival',recipients:'all',people:'50'}
assert.ok(buildProposals(cfg,[medal,ribbon]).choice)
for(const v of ribbon.variants)v.availability='Dostępne · 49 szt.'
assert.equal(buildProposals(cfg,[medal,ribbon]).choice,undefined)
for(const v of medal.variants)v.specs['Pasujące wstążki']='V3'
for(const v of ribbon.variants)v.availability='Dostępne · 50 szt.'
assert.equal(buildProposals(cfg,[medal,ribbon]).choice,undefined)
console.log('OK · kreator zestawów, budżety, podium, drużyny, napisy i dostępne wstążki')
