# Tocco Magico Codex

Sito statico autonomo per Tocco Magico Coiffure, realizzato con HTML, CSS e JavaScript senza dipendenze o font caricati da terze parti.

## Pagine

- `index.html`: presentazione del salone, servizi, recensioni e contatti.
- `lavori.html`: galleria con visualizzazione ingrandita, tastiera e swipe del browser.
- `prezzi.html`: listino completo ricavato dai dati presenti nella versione precedente.

Le traduzioni sono in `lang/`. Il cambio lingua usa JSON same-origin e inserisce il contenuto come testo; gli unici `<br>` ammessi nei valori tradotti sono creati come elementi HTML, senza interpretare markup arbitrario.
Il logo dorato e le favicon arrivano da `IMG/` nel repository GitHub e sono serviti da file locali.

## Sicurezza e pubblicazione

Il sito non raccoglie né invia dati personali e non contiene form, account o script di terze parti. L'unico codice lato server è la funzione delle recensioni, che usa una chiave salvata solo nelle variabili d'ambiente di Vercel. Mappe, social e recensioni si aprono solo quando la persona seleziona il relativo collegamento. Gli header di sicurezza sono predisposti in `_headers` (Netlify) e `vercel.json` (Vercel); per un altro hosting, applicare gli stessi header nella configurazione del server. La Strict-Transport-Security va servita esclusivamente da un dominio configurato per HTTPS.

La Content Security Policy parte da `default-src 'none'` e consente script, stili, immagini, font e connessioni solo dalla stessa origine. Non sono previste eccezioni per servizi esterni o immagini inline.

## Recensioni Google automatiche

`api/reviews.js` è una funzione serverless di Vercel che legge valutazione, numero di recensioni e le ultime recensioni dalla Google Places API (New). La pagina la chiama sulla stessa origine (`/api/reviews?lang=it`), quindi la Content Security Policy non cambia. La risposta resta in cache sulla CDN per 6 ore. Se la funzione non è configurata o Google non risponde, il sito mostra i valori statici scritti nell'HTML.

Configurazione su Vercel (Settings → Environment Variables):

- `GOOGLE_PLACES_API_KEY`: chiave di Google Cloud con la "Places API (New)" abilitata; meglio limitarla solo a quella API.
- `GOOGLE_PLACE_ID` (facoltativa): ID del luogo su Google Maps. Se manca, viene cercato per nome e indirizzo.

Google restituisce al massimo 5 recensioni, scelte da Google stesso; il sito ne mostra 3.

## Verifica dei contenuti prima della pubblicazione

La valutazione `4.9/5` e il conteggio di `11` recensioni erano mostrati nella versione precedente del sito; il riquadro rimanda a Google e chiarisce che i dati possono cambiare. Verificare i numeri aggiornati prima di pubblicare. Verificare anche listino, orari, recapiti, coordinate e traduzioni con il salone: sono stati ripresi o riformulati a partire dai file disponibili.
