# WalletConnect mit privatem Verbindungs-Dashboard

Die statische GitHub-Pages-Seite verbindet Trust Wallet oder andere WalletConnect-Wallets. Ein bestätigtes Verbindungsereignis wird nur nach separater Zustimmung an Supabase übertragen. Das private Dashboard unter dashboard.html lässt ausschließlich freigegebene, angemeldete Admin-E-Mails lesen.

Gespeichert werden die öffentliche EVM-Adresse, Netzwerk-ID, Verbindungsart und Zeitpunkt. Es werden keine Guthaben, Transaktionen, Signaturen, Recovery Phrases oder privaten Schlüssel abgefragt. Die Einträge bleiben bestehen, bis der Projektbetreiber sie in Supabase löscht. Die Erfassung lässt sich vor der Verbindung ablehnen. Ohne Signatur sind die Adressen Client-Meldungen und kein kryptografischer Eigentumsnachweis.

## Einrichtung

1. Supabase Project URL und Publishable key sind in supabase-config.js hinterlegt. Der Publishable key ist für Browser-Apps vorgesehen; niemals einen service_role-Schlüssel in diese Datei eintragen.
2. Führe supabase.sql genau einmal im Supabase SQL Editor aus. Die RLS-Regeln erlauben nur INSERT für Besucher und SELECT für angemeldete, freigegebene Admin-E-Mails.
3. Füge deine Admin-E-Mail in wallet_dashboard_admins ein. Ersetze die Adresse und führe diese Abfrage im SQL Editor aus:

       insert into public.wallet_dashboard_admins (email)
       values (lower('admin@example.com'));

4. Aktiviere Supabase Auth für E-Mail-Einmal-Links und trage in Auth → URL Configuration die Live-Dashboard-URL als Redirect ein: https://hermanbastig-del.github.io/my-web3-wallet/dashboard.html. Für den produktiven Versand an beliebige Adressen SMTP konfigurieren. Die erste Anmeldung legt den Auth-Benutzer an; nur die eingetragene Admin-E-Mail kann Wallet-Ereignisse lesen.
5. Veröffentliche alle Dateien dieses Ordners im GitHub-Pages-Repository. Für dieses Projekt ist das Admin-Dashboard anschließend unter /my-web3-wallet/dashboard.html erreichbar.

Die Dashboard-Anmeldung verwendet einen E-Mail-Einmal-Link, kein dauerhaftes Passwort. Ein nicht freigegebener Benutzer kann sich zwar authentifizieren, aber durch Row Level Security keine Wallet-Ereignisse lesen.

## Seiten

- Verbindungsseite: index.html
- Privates Admin-Dashboard: dashboard.html
- SQL-Schema und Zugriffsrichtlinien: supabase.sql
