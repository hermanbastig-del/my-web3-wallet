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
let injectedProvider;
let injectedHandlers;
let uri = '';
let isConnected = false;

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

const isTrustProvider = provider =>
  !!provider &&
  typeof provider.request === 'function' &&
  (provider.isTrust === true || provider.isTrustWallet === true);

const getTrustWalletProvider = () => {
  const trustNamespaceProvider =
    window.trustwallet?.ethereum || window.trustWallet?.ethereum;
  if (isTrustProvider(trustNamespaceProvider)) return trustNamespaceProvider;

  const injected = window.ethereum;
  if (isTrustProvider(injected)) return injected;

  const providers = injected?.providers;
  if (Array.isArray(providers)) {
    const trustProvider = providers.find(isTrustProvider);
    if (trustProvider) return trustProvider;
  }

  return null;
};

const resetQr = () => {
  uri = '';
  qrImg.removeAttribute('src');
  openWalletLink.hidden = true;
  openWalletLink.removeAttribute('href');
  copyBtn.disabled = true;
};

const removeInjectedListeners = () => {
  if (!injectedProvider || !injectedHandlers) return;
  injectedProvider.removeListener?.('accountsChanged', injectedHandlers.accountsChanged);
  injectedProvider.removeListener?.('chainChanged', injectedHandlers.chainChanged);
  injectedHandlers = undefined;
};

const showConnected = (address, chainId, method) => {
  accountEl.textContent = address;
  connectedArea.hidden = false;
  qrArea.hidden = true;
  isConnected = true;
  connectBtn.textContent = 'Wallet verbunden';
  statusEl.textContent = method === 'injected'
    ? `Direkt mit Trust Wallet verbunden${chainId ? ` (Chain ID ${chainId})` : ''}. Keine Transaktion ausgeführt.`
    : 'WalletConnect-Verbindung bestätigt. Keine Transaktion ausgeführt.';
};

const connectWithTrustExtension = async provider => {
  injectedProvider = provider;
  statusEl.textContent = 'Trust Wallet erkannt. Bitte die Verbindungsanfrage in der Erweiterung bestätigen …';

  // EIP-1193 permission request. The wallet itself displays the approval prompt.
  const accounts = await withTimeout(
    provider.request({ method: 'eth_requestAccounts' }),
    120000,
    'Trust Wallet hat die Verbindungsanfrage nicht beantwortet.'
  );

  if (!Array.isArray(accounts) || !accounts[0]) {
    throw new Error('Trust Wallet hat kein Konto freigegeben.');
  }

  let chainId = '';
  try {
    chainId = await provider.request({ method: 'eth_chainId' });
  } catch {
    // The account permission is sufficient to show the address.
  }

  const handlers = {
    accountsChanged: nextAccounts => {
      if (!Array.isArray(nextAccounts) || !nextAccounts[0]) {
        isConnected = false;
        connectedArea.hidden = true;
        accountEl.textContent = '';
        statusEl.textContent = 'Die Wallet hat die Kontofreigabe zurückgezogen.';
        connectBtn.textContent = 'Erneut verbinden';
        return;
      }
      accountEl.textContent = nextAccounts[0];
    },
    chainChanged: nextChainId => {
      statusEl.textContent = `Trust Wallet verbunden (Chain ID ${nextChainId}). Keine Transaktion ausgeführt.`;
    }
  };

  provider.on?.('accountsChanged', handlers.accountsChanged);
  provider.on?.('chainChanged', handlers.chainChanged);
  injectedHandlers = handlers;
  showConnected(accounts[0], chainId, 'injected');
};

const connectWithWalletConnect = async () => {
  qrArea.hidden = false;
  connectedArea.hidden = true;
  resetQr();

  statusEl.textContent = '1/3 – WalletConnect wird initialisiert …';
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
  // Optional EVM namespace: only the read-only eth_accounts method is requested.
  const result = await withTimeout(
    client.connect({
      optionalNamespaces: {
        eip155: {
          chains: ['eip155:1'],
          methods: ['eth_accounts'],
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
  const address = evmAccount ? evmAccount.split(':').slice(2).join(':') : 'Wallet-Verbindung bestätigt';
  showConnected(address, '', 'walletconnect');
};

connectBtn.addEventListener('click', async () => {
  if (isConnected) return;

  showError('');
  connectBtn.disabled = true;
  connectBtn.textContent = 'Wird vorbereitet …';
  connectedArea.hidden = true;
  isConnected = false;

  try {
    const trustProvider = getTrustWalletProvider();

    if (trustProvider) {
      // Prefer the installed Trust Wallet browser extension on desktop.
      await connectWithTrustExtension(trustProvider);
    } else {
      // On browsers without the extension, fall back to the WalletConnect QR flow.
      await connectWithWalletConnect();
    }
  } catch (e) {
    const denied = e?.code === 4001;
    showError(denied
      ? 'Die Verbindungsanfrage wurde in Trust Wallet abgelehnt.'
      : (e?.message || 'Verbindung fehlgeschlagen oder abgebrochen.'));

    if (uri && qrImg.src) {
      statusEl.textContent = 'Wallet-Anfrage noch offen. Prüfe Trust Wallet oder starte einen neuen Versuch.';
    } else {
      statusEl.textContent = denied
        ? 'Keine Verbindung hergestellt.'
        : 'Verbindung konnte nicht gestartet werden.';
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
    removeInjectedListeners();
    injectedProvider = undefined;
    session = undefined;
    isConnected = false;
    connectedArea.hidden = true;
    qrArea.hidden = true;
    resetQr();
    connectBtn.textContent = 'Wallet verbinden';
    statusEl.textContent = 'Wallet-Anzeige auf dieser Seite beendet. Eine erteilte Berechtigung kannst du in Trust Wallet verwalten.';
  } catch (e) {
    showError(e?.message || 'Trennen fehlgeschlagen.');
  }
});
