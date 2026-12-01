# ChainScope — Öffentlicher Wallet-Explorer

ChainScope fragt **eine öffentliche Adresse nach der anderen** bei öffentlichen Explorer-APIs ab und zeigt native Guthaben, jüngste Transaktionen und (für Ethereum) Token-Bestände an. Es ist eine echte, read-only Web-Anwendung; es gibt keine simulierten Kontostände.

> Öffentliche Blockchain-Daten sind pseudonym. Diese Anwendung kann keine unbekannten Personen oder „alle Wallets“ im Netz finden. Sie braucht eine konkrete öffentliche Adresse. Sie fragt niemals nach Seed-Phrases oder privaten Schlüsseln und kann keine Transaktion signieren oder versenden.

## Unterstützte Netzwerke

- Bitcoin Mainnet: Guthaben, bestätigte/offene Aktivität und jüngste Transaktionen über die mempool.space REST API.
- Ethereum Mainnet: ETH-Guthaben, jüngste Transaktionen und ERC-20-Bestände über Blockscout API v2.

## Lokal starten

Benötigt Node.js 18 oder neuer. Das Projekt hat keine installierbaren npm-Abhängigkeiten.

```bash
npm start
```

Öffne anschließend <http://localhost:4173>. Für eine statische Vorschau kann `index.html` direkt geöffnet werden; manche Browser beschränken dabei jedoch API-Zugriffe. Der lokale Server setzt zusätzliche Browser-Sicherheitsheader.

## Veröffentlichung

Der Ordner ist statisch und kann auf GitHub Pages, Netlify oder einem anderen statischen Host veröffentlicht werden. Für GitHub Pages den Inhalt dieses Ordners als Site-Verzeichnis einrichten. Die Explorer-Anbieter setzen öffentliche Rate-Limits; bei häufiger Nutzung kann ein selbst gehosteter Node oder ein Anbieter-Schlüssel nötig sein. Keine API-Schlüssel in öffentliches Browser-JavaScript schreiben.

## Datenquellen

- [mempool.space REST API: Adressen und Transaktionen](https://mempool.space/docs/api/rest)
- [Blockscout API-Dokumentation](https://docs.blockscout.com/)

## Datenschutz

Die eingegebene öffentliche Adresse wird direkt im Browser an den jeweiligen Explorer gesendet. Die letzte nachgeschlagene Adresse bleibt in `localStorage` dieses Browsers, damit die Eingabe nach einem Neuladen erhalten bleibt. Es werden keine Schlüssel oder Anmeldedaten gespeichert.

