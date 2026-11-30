import SignClient from 'https://esm.sh/@walletconnect/sign-client@2.21.1';
import QRCode from 'https://esm.sh/qrcode@1.5.4';
import './style.css';

const projectInput = document.querySelector('#projectId');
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
projectInput.value = localStorage.getItem('wcProjectId') || '';

const showError = msg => { errorEl.textContent = msg; errorEl.hidden = !msg; };

connectBtn.addEventListener('click', async () => {
  showError('');
  const projectId = projectInput.value.trim();
  if (!projectId) { showError('Bitte zuerst deine WalletConnect Project ID eintragen.'); return; }
  localStorage.setItem('wcProjectId', projectId);
  connectBtn.disabled = true;
  connectBtn.textContent = 'Wird vorbereitet …';
  qrArea.hidden = true;
  connectedArea.hidden = true;
  try {
    client = await SignClient.init({
      projectId,
      metadata: {
        name: 'Wallet verbinden',
        description: 'Wallet-Verbindung nur mit Nutzerbestätigung',
        url: location.href,
        icons: []
      }
    });
    const result = await client.connect({
      requiredNamespaces: {
        eip155: {
          chains: ['eip155:1'],
          methods: ['eth_chainId', 'eth_accounts'],
          events: ['chainChanged', 'accountsChanged']
        }
      }
    });
    uri = result.uri || '';
    if (!uri) throw new Error('WalletConnect hat keinen QR-Link erzeugt.');
    qrImg.src = await QRCode.toDataURL(uri, { width: 300, margin: 2 });
    qrArea.hidden = false;
    statusEl.textContent = 'QR-Code bereit. Scanne ihn in Trust Wallet und bestätige die Verbindung.';
    session = await result.approval();
    const accounts = session.namespaces?.eip155?.accounts || [];
    accountEl.textContent = accounts.length ? accounts[0].split(':').slice(-1)[0] : 'Verbindung bestätigt';
    connectedArea.hidden = false;
    statusEl.textContent = 'Wallet verbunden. Keine Transaktion ausgeführt.';
  } catch (e) {
    showError(e?.message || 'Verbindung fehlgeschlagen oder abgebrochen.');
  } finally {
    connectBtn.disabled = false;
    connectBtn.textContent = 'QR-Code erstellen';
  }
});
copyBtn.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(uri); statusEl.textContent = 'Link kopiert.'; }
  catch { showError('Kopieren nicht möglich. Bitte QR-Code scannen.'); }
});
disconnectBtn.addEventListener('click', async () => {
  try {
    if (client && session) await client.disconnect({ topic: session.topic, reason: { code: 6000, message: 'User disconnected' } });
    session = undefined; connectedArea.hidden = true; qrArea.hidden = true; statusEl.textContent = '';
  } catch (e) { showError(e?.message || 'Trennen fehlgeschlagen.'); }
});