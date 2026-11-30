import SignClient from 'https://esm.sh/@walletconnect/sign-client@2.21.1';
import QRCode from 'https://esm.sh/qrcode@1.5.4';

const connectBtn = document.querySelector('#connect');
const qrArea = document.querySelector('#qr-area');
const qrImg = document.querySelector('#qr');
const statusEl = document.querySelector('#status');
const copyBtn = document.querySelector('#copy');
const connectedArea = document.querySelector('#connected');
const accountEl = document.querySelector('#account');
const disconnectBtn = document.querySelector('#disconnect');
const errorEl = document.querySelector('#error');

let client, session, uri = '';
const projectId = 'b32b1f6c-0196-46fd-be35-30a6bff81bac';

const showError = msg => {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
};

const withTimeout = (promise, ms, message) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
]);

connectBtn.addEventListener('click', async () => {
  showError('');
  connectBtn.disabled = true;
  connectBtn.textContent = 'Wird vorbereitet …';
  qrArea.hidden = false;
  connectedArea.hidden = true;
  qrImg.removeAttribute('src');
  uri = '';
  statusEl.textContent = '1/3 – WalletConnect wird initialisiert …';

  try {
    client = await withTimeout(
      SignClient.init({
        projectId,
        metadata: {
          name: 'Wallet verbinden',
          description: 'Wallet-Verbindung nur mit Nutzerbestätigung',
          url: location.origin,
          icons: []
        }
      }),
      25000,
      'Zeitüberschreitung bei der WalletConnect-Initialisierung. Bitte prüfe die Projekt-ID und die Domain-Freigabe im WalletConnect-Dashboard.'
    );

    statusEl.textContent = '2/3 – Verbindung zum WalletConnect-Relay wird aufgebaut …';
    const result = await withTimeout(
      client.connect({
        requiredNamespaces: {
          eip155: {
            chains: ['eip155:1'],
            methods: ['eth_chainId', 'eth_accounts'],
            events: ['chainChanged', 'accountsChanged']
          }
        }
      }),
      25000,
      'Das WalletConnect-Relay antwortet nicht. Bitte prüfe die Domain-Freigabe und die Netzwerkverbindung.'
    );

    uri = result.uri || '';
    if (!uri) throw new Error('WalletConnect hat keinen QR-Link erzeugt.');

    qrImg.src = await QRCode.toDataURL(uri, { width: 300, margin: 2 });
    statusEl.textContent = '3/3 – QR-Code bereit. Scanne ihn in Trust Wallet und bestätige die Verbindung.';
    connectBtn.textContent = 'Auf Wallet-Bestätigung warten …';

    session = await withTimeout(
      result.approval(),
      120000,
      'Es kam innerhalb von 2 Minuten keine Wallet-Bestätigung. Scanne den QR-Code erneut oder starte einen neuen Versuch.'
    );

    const accounts = session.namespaces?.eip155?.accounts || [];
    accountEl.textContent = accounts.length ? accounts[0].split(':').slice(-1)[0] : 'Verbindung bestätigt';
    connectedArea.hidden = false;
    statusEl.textContent = 'Wallet verbunden. Keine Transaktion ausgeführt.';
  } catch (e) {
    showError(e?.message || 'Verbindung fehlgeschlagen oder abgebrochen.');
    if (uri && qrImg.src) {
      statusEl.textContent = 'Der QR-Code bleibt verfügbar. Prüfe die Wallet oder starte einen neuen Versuch.';
    } else {
      statusEl.textContent = 'Verbindung konnte nicht gestartet werden.';
    }
  } finally {
    connectBtn.disabled = false;
    connectBtn.textContent = 'Erneut versuchen';
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(uri);
    statusEl.textContent = 'Verbindungslink kopiert.';
  } catch {
    showError('Kopieren nicht möglich. Bitte QR-Code scannen.');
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
    statusEl.textContent = '';
  } catch (e) {
    showError(e?.message || 'Trennen fehlgeschlagen.');
  }
});
