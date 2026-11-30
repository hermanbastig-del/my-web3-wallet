# NEXA Digital Assets – Demo

Dieses Repository enthält eine statische Demonstrationsoberfläche für eine mögliche Krypto-Investmentplattform.

## Seiten

- `index.html`: öffentliche Landingpage
- `konto.html`: Kunden-Demo-Konto mit visuellen Ein- und Auszahlungsabläufen
- `wallet.html`: bisherige WalletConnect-Verbindungsdemo
- `dashboard.html`: bisheriges privates Wallet-Verbindungs-Dashboard

## Wichtiger Funktionsumfang

Die Ein- und Auszahlungsdialoge in `konto.html` sind **nur Frontend-Demos**. Sie senden keine Zahlungsaufträge, nehmen keine Bankdaten oder Wallet-Zieladressen entgegen, speichern keine Beträge und bewegen keine Fiat- oder Kryptowerte. Das Demo-Konto zeigt ausschließlich Platzhalterwerte.

GitHub Pages ist ein statischer Hosting-Dienst. Ein echter Kundenbereich benötigt zusätzlich mindestens ein sicheres Backend mit Authentifizierung, Datenbank/Ledger, serverseitiger Prüfung, Protokollierung und einem integrierten Zahlungs-/Verwahrungspartner. Zugangsdaten mit privilegierten Rechten dürfen niemals in Browser-JavaScript veröffentlicht werden.

## Vor einem Produktivstart in Deutschland/EU

Wer Kryptowerte-Dienstleistungen für Kunden erbringt, muss die konkrete Tätigkeit rechtlich einordnen und gegebenenfalls eine MiCA-Zulassung als CASP einholen. Die BaFin erklärt Zulassung und Verfahren auf ihrer [MiCA-Informationsseite](https://www.bafin.de/DE/Unternehmen/Erlaubnis/Erlaubnis_node.html). MiCA Art. 70 enthält Anforderungen zum Schutz von Kundengeldern; Zahlungsdienste dürfen nur von entsprechend zugelassenen Anbietern erbracht werden. Siehe [MiCA-Verordnung (EU) 2023/1114](https://eur-lex.europa.eu/eli/reg/2023/1114/oj/eng).

Zusätzlich sind – je nach Geschäftsmodell – unter anderem KYC/AML, Sanktionsprüfungen, sichere Verwahrung/Segregation von Kundengeldern und Kryptowerten, Beschwerdeverfahren, Risikoaufklärung, Datenschutz, Informationssicherheit, DORA und gegebenenfalls weitere Erlaubnisse zu prüfen. Die konkreten Anforderungen hängen davon ab, ob die Plattform beispielsweise nur vermittelt, Kryptowerte verwahrt, tauscht, Transfers ausführt oder Kundenportfolios verwaltet.

**Diese Demo ist weder eine Zulassung noch ein Nachweis, dass ein Unternehmen Finanz- oder Kryptowerte-Dienstleistungen anbieten darf.** Firmenname, Betreiberangaben, Impressum, Datenschutzerklärung, Vertragsunterlagen, Produktinformationen und Risikohinweise müssen vor einem öffentlichen Produktivbetrieb mit echten Kunden und Geldern ergänzt und fachlich geprüft werden.

## Veröffentlichung

Der GitHub-Actions-Workflow veröffentlicht den statischen Inhalt automatisch auf GitHub Pages, sobald Änderungen nach `main` gepusht werden.
