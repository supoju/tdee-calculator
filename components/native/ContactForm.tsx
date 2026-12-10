'use client';

import { useState, type FormEvent } from 'react';
import { Field, PrimaryAction } from '@/components/Layout';
import type { contactStrings } from '@/lib/ui-strings';

export default function ContactForm({t}: {t: typeof contactStrings}) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    if (!String(values.get('message') ?? '').trim()) {
      setStatus(t.empty);
      form.querySelector('textarea')?.focus();
      return;
    }
    setPending(true);
    setStatus('');
    try {
      const response = await fetch('/api/_site/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...Object.fromEntries(values), path: location.pathname}),
      });
      const result = await response.json();
      if (response.ok && result.status === 'stored') {
        form.reset();
        setStatus(t.sent);
      } else {
        setStatus(response.status === 429 ? t.rateLimit : t.failed);
      }
    } catch {
      setStatus(t.failed);
    } finally {
      setPending(false);
    }
  }

  return <form className="contact-form" data-shipsite-contact onSubmit={submit}>
    <Field label={t.email} htmlFor="reply-email">
      <input id="reply-email" name="email" type="email" autoComplete="email" maxLength={320} required readOnly={pending}/>
    </Field>
    <Field label={t.message} htmlFor="message">
      <textarea id="message" name="message" rows={4} maxLength={4000} required readOnly={pending}/>
    </Field>
    <PrimaryAction className="energy-primary" type="submit" disabled={pending} aria-busy={pending}>{pending ? t.sending : t.send}</PrimaryAction>
    <p data-shipsite-status role="status" aria-live="polite">{status}</p>
  </form>;
}
