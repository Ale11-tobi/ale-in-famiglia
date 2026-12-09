# Ale in Famiglia — versione GitHub Pages (statica)

Sito statico, senza server e senza database. Sfondo sempre bianco, mobile-first, in italiano.

## Indirizzi (dopo l'attivazione di GitHub Pages)

- **Famiglia (nonni):** `https://ale11-tobi.github.io/ale-in-famiglia/` — solo Oggi e Settimana, caratteri grandi, in sola lettura.
- **Admin (Ale):** `https://ale11-tobi.github.io/ale-in-famiglia/admin.html` — modifica il programma della settimana.

## Come funziona la sincronizzazione (leggere!)

GitHub Pages **non ha un database condiviso** e non può mandare notifiche push.

1. Ale modifica il programma in `admin.html` (le modifiche restano salvate sul suo telefono).
2. Ale preme **“Copia link da mandare ai nonni”** e manda il link ai nonni (es. su WhatsApp).
3. I nonni aprono quel link: il programma è codificato nel link stesso (`#p=...`) e viene salvato sul loro telefono. Da quel momento vedono il programma aggiornato anche aprendo l'indirizzo normale.
4. A ogni cambio, Ale deve rimandare il nuovo link. Senza il nuovo link, i nonni vedono l'ultimo programma ricevuto.

L'admin non ha una password in questa versione statica: non condividere il link di `admin.html` con altri.

## Programma base dei nonni

- Lunedì e giovedì: da Nonno Francino
- Martedì e venerdì: da Nonno Gionni e Nonna Gigia
- Mercoledì alterno: un mercoledì da Gionni e Gigia, quello dopo da Francino (ancora: 25 nov 2026 = Gionni e Gigia, 2 dic 2026 = Francino, 9 dic 2026 = Gionni e Gigia… fino a giugno 2027)
- Quando va da Nonno Francino, a prenderlo è sempre Nonno Gionni (regola automatica, modificabile per singolo giorno).
- Dove va: Casa di Nonno Francino / Casa di Nonno Gionni e Nonna Gigia / Casa mia
- Chi lo viene a prendere: Mamma / Papà / Nonno Gionni / Amico

L'orario di uscita non è preimpostato: Ale lo imposta in admin (può applicare lo stesso orario a tutta la settimana con un tap).

## Per la versione completa

Sincronizzazione automatica tra dispositivi, login separati admin/familiari, inviti monouso e notifiche push reali richiedono la versione Next.js + Supabase (cartella `~/workspace/ale-in-famiglia/`), da pubblicare su Vercel con un progetto Supabase. Quella versione è già pronta nel codice: servono solo gli account gratuiti di Supabase e Vercel.

## File

- `index.html` — vista Famiglia (Oggi / Settimana)
- `admin.html` — vista Admin
- `app.js` — logica condivisa (stato, link condiviso, rendering)
- `schedule.js` — programma base dei nonni (logica pura, testabile)
- `styles.css`, `sw.js`, `manifest.webmanifest`, `icon.svg`
