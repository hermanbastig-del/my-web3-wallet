import SignClient from 'https://esm.sh/@walletconnect/sign-client@2.26.0';
import QRCode from 'https://esm.sh/qrcode@1.5.4';

const connectBtn = document.querySelector('#connect');
const qrArea = document.querySelector('#qr-area');
const qrImg = document.querySelector('#qr');
const statusEl = document.querySelector('#status');
const copyBtn = document.querySelector('#copy');
const openWalletLink = document.querySelector('#open-wallet');
const connectedArea = document.querySelector('#connected');
const accountEl = document.querySelector('#account');
const disconnectBtn = document.querySelector('#disconnect');
const errorEl = document.querySelector('#error');

let client;
let session;
let uri = '';
const projectId = 'b13c3dfe7d4f19835eb8828204ca2758';
const approvalTimeoutMs = 270000;

const showError = msg => {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
};

const withTimeout = (promise, ms, message) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
]);

const resetQr = () => {
  uri = '';
  qrImg.removeAttribute('src');
  openWalletLink.hidden = true;
  openWalletLink.removeAttribute('href');
  copyBtn.disabled = true;
};

connectBtn.addEventListener('click', async () => {
  showError('');
  connectBtn.disabled = true;
  connectBtn.textContent = 'Wird vorbereitet …';
  qrArea.hidden = false;
  connectedArea.hidden = true;
  resetQr();
  statusEl.textContent = '1/3 – WalletConnect wird initialisiert …';

  try {
    client = await withTimeout(
      SignClient.init({
        projectId,
        metadata: {
          name: 'Wallet verbinden',
          description: 'Nur Lesezugriff auf öffentliche Wallet- und Netzwerkinformationen',
          url: location.origin,
          icons: []
        }
      }),
      25000,
      'WalletConnect konnte nicht initialisiert werden. Bitte prüfe die Projekt-ID und die Domain-Freigabe im WalletConnect-Dashboard.'
    );

    statusEl.textContent = '2/3 – Sichere Verbindung wird vorbereitet …';
    // Trust Wallet documents optionalNamespaces for EVM dApp connections.
    // These are read-only methods only: no signatures and no transactions.
    const result = await withTimeout(
      client.connect({
        optionalNamespaces: {
          eip155: {
            chains: ['eip155:1'],
            methods: ['eth_accounts', 'eth_chainId'],
            events: ['chainChanged', 'accountsChanged']
          }
        }
      }),
      25000,
      'WalletConnect konnte keine Verbindung zum Relay aufbauen. Bitte prüfe Netzwerk und Domain-Freigabe.'
    );

    uri = result.uri || '';
    if (!uri) throw new Error('WalletConnect hat keinen Verbindungslink erzeugt.');

    qrImg.src = await QRCode.toDataURL(uri, { width: 320, margin: 3, errorCorrectionLevel: 'M' });
    openWalletLink.href = `https://link.trustwallet.com/wc?uri=${encodeURIComponent(uri)}`;
    openWalletLink.hidden = false;
    copyBtn.disabled = false;
    statusEl.textContent = '3/3 – QR-Code bereit. Scanne ihn in Trust Wallet und bestätige die Verbindungsanfrage.';
    connectBtn.textContent = 'Auf Wallet-Bestätigung warten …';

    session = await withTimeout(
      result.approval(),
      approvalTimeoutMs,
      'Nach 4 Minuten und 30 Sekunden ist keine Wallet-Bestätigung eingegangen. Erstelle einen neuen QR-Code und bestätige ihn direkt in Trust Wallet.'
    );

    const namespaces = session.namespaces || {};
    const accounts = Object.values(namespaces).flatMap(namespace => namespace.accounts || []);
    const evmAccount = accounts.find(account => account.startsWith('eip155:'));
    accountEl.textContent = evmAccount ? evmAccount.split(':').slice(2).join(':') : 'Wallet-Verbindung bestätigt';
    connectedArea.hidden = false;
    qrArea.hidden = true;
    statusEl.textContent = 'Wallet verbunden. Es wurde keine Transaktion ausgeführt.';
    connectBtn.textContent = 'Wallet verbunden';
  } catch (e) {
    showError(e?.message || 'Verbindung fehlgeschlagen oder abgebrochen.');
    if (e?.message?.includes('4 Minuten und 30 Sekunden')) {
      resetQr();
      statusEl.textContent = 'Dieser QR-Code ist abgelaufen. Erstelle bitte einen neuen.';
    } else if (uri && qrImg.src) {
      statusEl.textContent = 'Wallet-Anfrage noch offen. Prüfe Trust Wallet oder starte einen neuen Versuch.';
    } else {
      statusEl.textContent = 'Verbindung konnte nicht gestartet werden.';
    }
    connectBtn.textContent = 'Erneut versuchen';
  } finally {
    connectBtn.disabled = false;
  }
});

copyBtn.addEventListener('click', async () => {
  if (!uri) return;
  try {
    await navigator.clipboard.writeText(uri);
    statusEl.textContent = 'WalletConnect-Verbindungslink kopiert.';
  } catch {
    showError('Kopieren nicht möglich. Bitte QR-Code scannen oder Trust Wallet öffnen.');
  }
});

disconnectBtn.addEventListener('click', async () => {
  try {
    if (client && session) {
      await client.disconnect({
        topic: session.topic,
        reason: { code: 6000, message: 'User disconnected' }
      });
    }
    session = undefined;
    connectedArea.hidden = true;
    qrArea.hidden = true;
    resetQr();
    connectBtn.textContent = 'QR-Code erstellen';
    statusEl.textContent = 'Wallet getrennt.';
  } catch (e) {
    showError(e?.message || 'Trennen fehlgeschlagen.');
  }
});
