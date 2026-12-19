# Tocco Magico Codex

Sito statico autonomo per Tocco Magico Coiffure, realizzato con HTML, CSS e JavaScript senza dipendenze o font caricati da terze parti.

## Pagine

- `index.html`: presentazione del salone, servizi, recensioni e contatti.
- `lavori.html`: galleria con visualizzazione ingrandita, tastiera e swipe del browser.
- `prezzi.html`: listino completo ricavato dai dati presenti nella versione precedente.

Le traduzioni sono in `lang/`. Il cambio lingua usa JSON same-origin e inserisce il contenuto come testo; gli unici `<br>` ammessi nei valori tradotti sono creati come elementi HTML, senza interpretare markup arbitrario.
Il logo dorato e le favicon arrivano da `IMG/` nel repository GitHub e sono serviti da file locali.

## Sicurezza e pubblicazione

Il sito non raccoglie né invia dati personali e non contiene un backend, form, account, segreti o script di terze parti. Mappe, social e recensioni si aprono solo quando la persona seleziona il relativo collegamento. Gli header di sicurezza sono predisposti in `_headers` (Netlify) e `vercel.json` (Vercel); per un altro hosting, applicare gli stessi header nella configurazione del server. La Strict-Transport-Security va servita esclusivamente da un dominio configurato per HTTPS.

La Content Security Policy parte da `default-src 'none'` e consente script, stili, immagini, font e connessioni solo dalla stessa origine. Non sono previste eccezioni per servizi esterni o immagini inline.

## Verifica dei contenuti prima della pubblicazione

La valutazione `4.9/5` e il conteggio di `11` recensioni erano mostrati nella versione precedente del sito; il riquadro rimanda a Google e chiarisce che i dati possono cambiare. Verificare i numeri aggiornati prima di pubblicare. Verificare anche listino, orari, recapiti, coordinate e traduzioni con il salone: sono stati ripresi o riformulati a partire dai file disponibili.
