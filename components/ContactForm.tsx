'use client'

import Link from 'next/link'
import {CircleCheck, Send} from 'lucide-react'
import {useId, useState, useSyncExternalStore, type FormEvent} from 'react'
import styles from './Contact.module.css'

type Field = 'email' | 'message'
type Status = 'idle' | 'pending' | 'success' | {error: string}
const subscribe = () => () => {}

function fieldError(field: Field, value: string) {
 const text = value.trim()
 if (field === 'email') {
  if (!text) return 'Podaj testowy adres e-mail.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Wpisz poprawny adres, np. test@example.org.'
 } else if (text.length < 10) {
  return 'Wpisz wiadomość zawierającą co najmniej 10 znaków.'
 }
 return ''
}

export function ContactForm() {
 const id = useId()
 // The endpoint accepts JSON only. Wait for the submit handler before enabling the button.
 const ready = useSyncExternalStore(subscribe, () => true, () => false)
 const [status, setStatus] = useState<Status>('idle')
 const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
 const pending = status === 'pending'

 function validation(field: Field) {
  function check(event: FormEvent<HTMLInputElement | HTMLTextAreaElement>) {
   const error = fieldError(field, event.currentTarget.value)
   setErrors(previous => ({...previous, [field]: error}))
  }
  return {
   onBlur: check,
   onChange: errors[field] ? check : undefined,
   'aria-invalid': Boolean(errors[field]),
   'aria-describedby': errors[field] ? id + field + '-error' : undefined,
  }
 }

 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if (pending) return
  const form = event.currentTarget
  const fields = new FormData(form)
  const email = String(fields.get('email') || '').trim()
  const message = String(fields.get('message') || '').trim()
  const issues = {email: fieldError('email', email), message: fieldError('message', message)}
  setErrors(issues)
  if (issues.email || issues.message) {
   const invalid = form.elements.namedItem(issues.email ? 'email' : 'message')
   if (invalid instanceof HTMLElement) invalid.focus()
   return
  }
  setStatus('pending')
  try {
   const response = await fetch('/api/contact', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({name: String(fields.get('name') || '').trim(), email, message, website: fields.get('website')}),
   })
   const result = await response.json()
   if (!response.ok || result?.ok !== true) {
    setStatus({error: result?.error || 'Nie udało się zapisać wiadomości. Spróbuj ponownie.'})
    return
   }
   form.reset()
   setStatus('success')
  } catch {
   setStatus({error: 'Brak potwierdzenia zapisu. Sprawdź połączenie i spróbuj ponownie.'})
  }
 }

 return <form className={styles.form} aria-labelledby={id + 'title'} aria-describedby={id + 'note'}
  method="post" action="/api/contact" autoComplete="off" noValidate onSubmit={submit}
  onInput={() => setStatus('idle')}>
  <div>
   <h2 id={id + 'title'}>Napisz do nas</h2>
   <p className={styles.note} id={id + 'note'}><strong>Tryb testowy.</strong> Wpisuj wyłącznie fikcyjne dane. Wiadomości zapisujemy w panelu. Nie wysyłamy automatycznych e-maili.</p>
  </div>
  <input hidden tabIndex={-1} autoComplete="off" name="website" type="text"/>
  <div className={styles.fields}>
   <div>
    <label htmlFor={id + 'name'}>Imię <span>(opcjonalnie)</span></label>
    <input id={id + 'name'} name="name" type="text" maxLength={80} readOnly={pending}/>
   </div>
   <div>
    <label htmlFor={id + 'email'}>Adres e-mail</label>
    <input id={id + 'email'} name="email" placeholder="test@example.org" type="email"
     required maxLength={254} readOnly={pending} {...validation('email')}/>
    {errors.email && <p role="alert" className={styles.error} id={id + 'email-error'}>{errors.email}</p>}
   </div>
  </div>
  <div>
   <label htmlFor={id + 'message'}>Wiadomość <span>10–2000 znaków</span></label>
   <textarea id={id + 'message'} name="message" rows={3} required minLength={10} maxLength={2000}
    readOnly={pending} {...validation('message')}/>
   {errors.message && <p role="alert" className={styles.error} id={id + 'message-error'}>{errors.message}</p>}
  </div>
  <div role="status" className={styles.status}>
   {status === 'success' && <><CircleCheck size={19} aria-hidden/>Wiadomość testowa została zapisana w panelu.</>}
  </div>
  {typeof status === 'object' && <p className={styles.error} role="alert">{status.error}</p>}
  <noscript>Włącz JavaScript, aby wysłać wiadomość, lub zadzwoń do pracowni.</noscript>
  <div className={styles.actions}>
   <button className="pmBtn primary" type="submit" disabled={!ready || pending}>
    {pending ? 'Wysyłanie…' : 'Wyślij wiadomość'} <Send aria-hidden size={18}/>
   </button>
   <Link href="/polityka-prywatnosci">Polityka prywatności</Link>
  </div>
 </form>
}
