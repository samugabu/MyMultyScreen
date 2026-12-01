# MyMultyScreen

Web app per gestire le proprie collezioni (serie TV, film, animazione, LEGO, libri), interamente lato client: HTML, CSS e JavaScript, senza backend.

## Struttura

```
index.html
css/style.css
js/app.js
```

## Avvio

Aprire `index.html` nel browser, oppure servire la cartella con un server statico:

```
python3 -m http.server 8000
```

Poi visitare `http://localhost:8000`.

## Pubblicazione con GitHub Pages

1. Caricare i file nel repository.
2. Impostazioni, Pages, sorgente: branch `main`, cartella `/ (root)`.
3. L'app sara' disponibile all'indirizzo indicato da GitHub.

## Configurazione

- Le chiavi API TMDB e Rebrickable si inseriscono dal menu "dati" dell'app e restano salvate nel browser. Non sono presenti nel codice.
- Il logo TMDB nel footer e' opzionale: per mostrarlo aggiungere un file `tmdb-logo.svg` nella radice del progetto.

## Dipendenze

- SheetJS (caricato da CDN) per import ed export Excel.
- Google Fonts: Plus Jakarta Sans e JetBrains Mono.

## Crediti

Questo prodotto utilizza le API di TMDB ma non e' approvato o certificato da TMDB. Dati sulla disponibilita' in streaming forniti da JustWatch.
