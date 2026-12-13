# ChainScope — Wallet-Dashboard für eigene Adressen

ChainScope ist eine echte read-only Web-Anwendung. Sie zeigt öffentliche Live-Daten für Adressen, die der Nutzer selbst in die Watchlist einträgt. Die Liste ist auf 25 Adressen begrenzt und wird nur auf Klick abgefragt; es gibt keinen Scanner, der unbekannte Wallets im Netzwerk sucht.

## Funktionen

- Bitcoin Mainnet: BTC-Kontostand, Transaktionszahl und offene Aktivität über mempool.space.
- Ethereum Mainnet: ETH-Guthaben, Transaktionszahl, allgemeine ERC-20-Bestände sowie das offizielle USDT-ERC-20 über Blockscout. USDT wird anhand des von Tether veröffentlichten Ethereum-Vertrags `0xdAC17F958D2ee523a2206206994597C13D831ec7` erkannt, nicht anhand eines beliebigen Token-Symbols.
- Watchlist mit manuellem Aktualisieren; gespeicherte Adressen lassen sich entfernen.
- Detailansicht mit letzten Transaktionen und Link zum jeweiligen Explorer.
- Telegram-Mini-App-Erkennung, Telegram `ready()`/`expand()` und Watchlist-Speicherung in `CloudStorage`, sofern die Telegram-App und Bot-Version dies unterstützen.
- Außerhalb von Telegram bleibt die Watchlist im `localStorage` dieses Browsers.

Die Eingabe fragt niemals nach Seed-Phrase oder privatem Schlüssel. Es gibt keine Wallet-Verbindung, Verwahrung, Signierung oder Transaktionsfunktion. Die Watchlist speichert ausschließlich Chain-Namen und öffentliche Adressen. Unterstützt werden derzeit Bitcoin Mainnet und Ethereum Mainnet; USDT auf TRON oder anderen Netzwerken wird nicht ausgewiesen.

## Lokal starten

Benötigt Node.js 18 oder neuer. Das Projekt hat keine npm-Abhängigkeiten.

```bash
npm start
```

Öffne danach <http://localhost:4173>. Für Telegram muss die Web-App unter einer öffentlich erreichbaren HTTPS-Adresse liegen.

## Tests

`npm test` führt einen automatisierten Oberflächentest mit simulierten Explorer-Antworten aus. Dabei werden keine echten Wallet-Adressen an Blockchain-Explorer gesendet.

## Telegram-Mini-App verbinden

Für die Verbindung ist ein Telegram-Bot erforderlich. Dieser Workspace hat noch keinen Bot; daher ist die Oberfläche Telegram-kompatibel, aber der Bot muss noch vom Inhaber angelegt und verknüpft werden.

1. Öffne [@BotFather](https://t.me/BotFather) und erstelle mit `/newbot` einen Bot.
2. Registriere eine Mini App bzw. setze mit `/setmenubutton` die Menü-Schaltfläche und trage die HTTPS-Adresse der veröffentlichten App ein.
3. Nach Merge und GitHub-Pages-Deployment dieses PRs lautet die App-Adresse voraussichtlich `https://hermanbastig-del.github.io/my-web3-wallet/wallet-finder/`.
4. Öffne den Bot in Telegram und starte die Mini App über die konfigurierte Schaltfläche. Die App erkennt Telegram automatisch und nutzt dessen CloudStorage für die Watchlist, wenn verfügbar.

Telegram erzeugt beim Anlegen einen Bot-Token. Dieser bleibt geheim und wird für diese statische read-only App nicht benötigt. Teile ihn nicht im Chat oder in diesem Repository. Telegram warnt außerdem, `initDataUnsafe` nicht als vertrauenswürdige Authentifizierung zu verwenden; ChainScope verwendet es nicht.

## Datenquellen und Plattform-Dokumentation

- [mempool.space REST API](https://mempool.space/docs/api/rest)
- [Blockscout API](https://docs.blockscout.com/)
- [Tether: offizielle unterstützte Protokolle und Vertragsadressen](https://tether.to/en/supported-protocols/)
- [Telegram Mini Apps: Web-App-Initialisierung, Menübutton und CloudStorage](https://core.telegram.org/bots/webapps)
- [Telegram BotFather und Bot-Erstellung](https://core.telegram.org/bots/features)

## Datenschutz

Beim Aktualisieren sendet der Browser die jeweilige öffentliche Adresse an den zugehörigen Blockchain-Explorer. Telegram kann die Watchlist mit der Telegram-CloudStorage-Funktion pro Nutzer und Bot speichern. Öffentliche Adressen können trotzdem einer Person zuordenbar sein; füge nur Adressen hinzu, die du rechtmäßig beobachten darfst.

