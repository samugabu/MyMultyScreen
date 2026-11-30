# MyMultyScreen

Web app personale per catalogare e tenere traccia di serie TV, film, animazioni, set LEGO e libri. Funziona interamente nel browser, senza server e senza database esterni: i dati restano sul tuo dispositivo.

Versione corrente: 2.7.0-ultimate

## Funzionalità

- **Dashboard**: numeri della collezione, tempo dedicato, classifiche, analisi per generi e piattaforme, riepilogo LEGO e libri.
- **Cataloghi**: Serie TV, Film, Animazione, LEGO e Libri, con vista a griglia o a tabella, filtri, ordinamenti, voti, rewatch e lista dei titoli da guardare o leggere.
- **Calendario & In corso**: serie in visione con avanzamento per episodio e calendario delle prossime uscite, con esportazione in formato ICS.
- **Cosa guardo stasera?**: suggerimento rapido, nella barra in alto e con il tasto S.
- **Saghe**: raggruppamento dei titoli per saga, con ordine personalizzabile.
- **Libri**: autore, genere, pagine, anno e copertina da Open Library, senza chiavi. Il pulsante "Registra lettura" salva pagina e data, aggiorna lo stato del libro e può chiuderlo come letto.
- **Statistiche**: riepilogo annuale, mappa di attività, Titan Arena (classifica a sfide), Hall of Fame dei personaggi inseriti a mano con classifica generale e una per ogni valore, voto medio per genere e per piattaforma, e statistiche di lettura (libri per anno, pagine per mese, ritmo medio, giorni di fila, autori più letti).
- **Trofei**: obiettivi sbloccabili in base a quanto hai visto e letto, calcolati con la stessa definizione di "completato" usata dalla dashboard.
- **AI locale**: analisi dei gusti eseguita interamente nel browser, senza API esterne. Studia voti, generi, piattaforme, formati e durate per:
  - consigliare cosa guardare, con compatibilità stimata e motivazione, e permettere di nascondere i titoli non interessanti;
  - rispondere a domande in linguaggio naturale, per esempio "film breve fantasy su Netflix" o "ho 90 minuti";
  - suggerire cosa rivedere e cosa riprendere;
  - trovare i titoli simili a uno scelto, con collegamento ai consigli TMDB;
  - mostrare il profilo di gusto con osservazioni sulle tue abitudini e l'indicazione delle schede da completare.
- **Controlla**: ricerca di duplicati, titoli simili, segnaposto, refusi, generi non coerenti e schede incomplete.
- **Compila automaticamente** (in Controlla): completa i dati mancanti con TMDB per film e serie, Open Library per i libri e Rebrickable per i LEGO. Compila solo i campi vuoti, traduce i generi nel vocabolario dell'app, ricava la piattaforma dai servizi di streaming disponibili in Italia, può lavorare solo sui titoli da guardare o leggere, chiede conferma nei casi ambigui e permette di annullare tutte le modifiche.
- **Date di visione mancanti** (in Controlla): per film e animazioni già visti senza data, assegna una data casuale tra il 1 gennaio 2020 e oggi. Non tocca le date già inserite e si può annullare.
- **Progetti**: bacheca di attività in colonne (da fare, in corso, completato).
- **Codice**: appunti e pagine di testo, con importazione da file Word.
- **Sistema & backup**: stato dell'archiviazione e gestione dei backup.
- **Account**: profili locali, ognuno con il proprio database.

## Struttura del progetto

```
index.html              struttura della pagina e ordine di caricamento degli script
style.css               stili e temi chiaro/scuro
js/                     codice dell'applicazione, un file per area
  seed.js               dati iniziali
  core.js               costanti, definizione dei campi, funzioni di utilità
  auth.js               database e account
  model.js              operazioni sui dati, calcoli derivati, navigazione
  catalog.js            card, schede di dettaglio, ricerca, tabelle
  dashboard.js          dashboard e definizione dei trofei
  ai.js                 AI locale
  ultimate-pages.js     pagine Trofei e Sistema
  views.js              dashboard classica e rendering delle pagine
  sagas.js              saghe
  check.js              controlli sui dati
  forms.js              moduli di inserimento e modifica
  io.js                 esportazione e importazione
  backup.js             backup e salvataggio automatico
  tmdb.js               integrazione con TMDB
  calendar.js           calendario delle uscite
  enrich.js             compilazione automatica, Open Library, Rebrickable
  lego.js               funzioni dei set LEGO
  reading.js            registro e statistiche di lettura
  stats-wrapped.js      riepiloghi annuali e mappa di attività
  hof.js                Hall of Fame dei personaggi
  titan.js              Titan Arena
  stats.js              pagina Statistiche
  ics.js                esportazione del calendario
  ui.js                 barra laterale e animazioni
  notes.js              appunti e importazione Word
  pwa.js                supporto PWA
  events.js             scorciatoie, azioni e gestori degli eventi
  main.js               avvio
tests/                  test automatici
scripts/build-single.js generatore del file HTML unico
.github/workflows/      integrazione continua
```

Gli script sono file JavaScript classici, caricati da `index.html` nell'ordine indicato: condividono lo stesso ambito globale, quindi l'ordine conta. Un test verifica che ogni file sia collegato e che nessuna dichiarazione ne sovrascriva un'altra.

## Avvio

Apri `index.html` in un browser moderno.

Per il funzionamento come app installabile (PWA) e per alcune funzioni del browser serve servire i file via HTTP. In locale, dalla cartella del progetto:

```
python3 -m http.server 8000
```

poi apri `http://localhost:8000`.

### Pubblicazione su GitHub Pages

1. Carica il contenuto del progetto nel repository.
2. In Settings, sezione Pages, scegli il branch principale e la cartella root.
3. L'app sarà raggiungibile all'indirizzo che GitHub mostra nella stessa pagina.

### File HTML unico

```
npm install
npm run build:single
```

Crea `dist/MyMultyScreen.html`, con stili e script incorporati, utile per condividere o aprire l'app con un solo file.

## Test

I test avviano l'app in un browser simulato (jsdom) con un database IndexedDB finto, registrano un utente di prova e usano le pagine come farebbe una persona. Le chiamate a TMDB e Open Library sono sostituite da risposte simulate, quindi non servono chiavi né connessione.

```
npm install
npm test
```

Servono Node 20 o successivo. I test coprono:

- avvio dell'app e apertura di tutte le pagine senza errori;
- struttura del progetto: file collegati, nessuna dichiarazione duplicata, nessun commento nel codice;
- controllo dei refusi, compresi i confini di parola;
- AI locale: comprensione delle domande, filtri, consigli, nascondere e ripristinare;
- conteggio dei contenuti completati e dei trofei;
- compilazione automatica con TMDB, deduzione della piattaforma e annullamento;
- Open Library, registro di lettura e statistiche di lettura;
- generazione e avvio del file HTML unico.

### Integrazione continua

Il workflow `.github/workflows/test.yml` esegue i test con Node 20 e 22 a ogni push e a ogni pull request, genera il file HTML unico e lo rende scaricabile come artefatto.

## Configurazione

Le chiavi API non sono incluse nel repository: si inseriscono dall'app e vengono salvate solo nel browser.

- **TMDB**: serve per episodi, date delle prossime puntate, piattaforme di streaming, locandine, consigli e compilazione automatica. Si ottiene gratuitamente su themoviedb.org, in Impostazioni, sezione API.
- **Rebrickable**: serve per i dati dei set LEGO. Si ottiene gratuitamente su rebrickable.com, in Account, Impostazioni, API.
- **Open Library**: non richiede chiavi.

## Dati e backup

- I cataloghi sono salvati in IndexedDB, uno per profilo. Le impostazioni sono salvate in localStorage.
- Esportazione dei dati in JSON (backup completo), SQL e Excel.
- Salvataggio automatico su un file locale nei browser che supportano la File System Access API.
- Cancellare i dati del sito dal browser elimina anche i dati dell'app: conserva sempre un backup JSON recente.

## Scorciatoie da tastiera

| Tasto | Azione |
| --- | --- |
| / | Cerca nella scheda corrente |
| N | Aggiungi un elemento |
| S | Cosa guardo stasera? |
| T | Cambia tema chiaro o scuro |
| B | Protezione dei dati |
| C | Apri Codice (appunti) |
| M | Apri o chiudi il menu laterale |
| ? | Mostra l'elenco delle scorciatoie |
| Esc | Chiudi le finestre ed esci dalla ricerca |

Le scorciatoie non funzionano mentre si scrive in un campo o con una finestra aperta.

## Dipendenze esterne

- Google Fonts (JetBrains Mono, Plus Jakarta Sans).
- SheetJS 0.18.5, caricata da cdnjs, per l'esportazione in Excel.
- API di TMDB e di Rebrickable, solo se inserisci le relative chiavi, e Open Library per i libri.
- Facoltativo: un file `tmdb-logo.svg` nella radice del progetto per mostrare il logo TMDB nel piede di pagina. Se manca, il logo viene semplicemente nascosto.

## Crediti

Questo prodotto usa le API di TMDB ma non è approvato né certificato da TMDB. I dati sulla disponibilità in streaming sono forniti da JustWatch. I dati dei libri provengono da Open Library.
