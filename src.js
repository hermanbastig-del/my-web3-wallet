import SignClient from 'https://esm.sh/@walletconnect/sign-client@2.26.0'
import QRCode from 'https://esm.sh/qrcode@1.5.4'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, isSupabaseConfigured } from './supabase-config.js'

const connectBtn = document.querySelector('#connect')
const connectLabel = document.querySelector('#connect-label')
const consentCheckbox = document.querySelector('#dashboard-consent')
const setupMessage = document.querySelector('#setup-message')
const qrArea = document.querySelector('#qr-area')
const qrImg = document.querySelector('#qr')
const statusEl = document.querySelector('#status')
const copyBtn = document.querySelector('#copy')
const openWalletLink = document.querySelector('#open-wallet')
const connectedArea = document.querySelector('#connected')
const connectPanel = document.querySelector('#connect-panel')
const connectedStatus = document.querySelector('#connected-status')
const syncStatus = document.querySelector('#dashboard-sync-status')
const accountEl = document.querySelector('#account')
const disconnectBtn = document.querySelector('#disconnect')
const errorEl = document.querySelector('#error')
const balanceAmount = document.querySelector('#balance-amount')
const balanceStatus = document.querySelector('#balance-status')
const balanceNetwork = document.querySelector('#balance-network')
const balanceRefresh = document.querySelector('#balance-refresh')
const assetAmount = document.querySelector('#asset-amount')
const receiveCard = document.querySelector('#receive-card')
const receiveQr = document.querySelector('#receive-qr')
const receiveAddress = document.querySelector('#receive-address')
const receiveStatus = document.querySelector('#receive-status')
const copyAddressButton = document.querySelector('#copy-address')
const activityLink = document.querySelector('#activity-link')
const sendToInput = document.querySelector('#send-to')
const sendAmountInput = document.querySelector('#send-amount')
const sendButton = document.querySelector('#send-transaction')
const sendStatus = document.querySelector('#send-status')
const sendTxLink = document.querySelector('#send-tx-link')
const sendCard = document.querySelector('#send-card')
const sendQuickAction = document.querySelector('#send-quick-action')
const installButton = document.querySelector('#install-app')
const installStatus = document.querySelector('#install-status')
const receiveQuickAction = document.querySelector('#receive-quick-action')

const dashboard = isSupabaseConfigured ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null
let client
let clientPromise
let session
let injectedProvider
let injectedHandlers
let uri = ''
let isConnected = false
let isBusy = false
let isSending = false
let currentAddress = ''
let currentChainId = ''
let activeConnectionMethod = ''
let deferredInstallPrompt

const projectId = 'b13c3dfe7d4f19835eb8828204ca2758'
const approvalTimeoutMs = 270000

const showError = message => {
  errorEl.textContent = message
  errorEl.hidden = !message
}

const withTimeout = (promise, ms, message) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(message)), ms)
  promise.then(value => { clearTimeout(timer); resolve(value) }, error => { clearTimeout(timer); reject(error) })
})

const updateConnectAvailability = () => {
  const consentGiven = consentCheckbox.checked
  connectBtn.disabled = isBusy || isConnected
  if (consentGiven && isSupabaseConfigured) {
    setupMessage.textContent = 'Scanne den Code mit Trust Wallets Scanner und bestätige „Verbinden“. Danach werden mit deiner Zustimmung die Verbindungsdaten gespeichert.'
  } else if (consentGiven) {
    setupMessage.textContent = 'Scanne den Code mit Trust Wallets Scanner und bestätige „Verbinden“. Supabase ist nicht eingerichtet, daher werden keine Verbindungsdaten gespeichert.'
  } else {
    setupMessage.textContent = 'Öffne Trust Wallet auf dem Handy, tippe auf „Scannen“ und erfasse den QR-Code. Bestätige danach „Verbinden“ in Trust Wallet. Ohne Häkchen werden keine Verbindungsdaten gespeichert.'
  }
}

const getClient = () => {
  if (client) return Promise.resolve(client)
  if (!clientPromise) {
    clientPromise = withTimeout(SignClient.init({
      projectId,
      metadata: {
        name: 'Walletblick',
        description: 'Walletblick ETH-Dashboard',
        url: location.origin,
        icons: []
      }
    }), 25000, 'WalletConnect konnte nicht initialisiert werden. Prüfe Netzwerk und Project ID.')
      .then(activeClient => {
        client = activeClient
        client.on('session_delete', ({ topic }) => {
          if (session?.topic !== topic) return
          session = undefined
          isConnected = false
          currentAddress = ''
          currentChainId = ''
          activeConnectionMethod = ''
          updateSendAvailability()
          connectedArea.hidden = true
          connectPanel.hidden = false
          connectLabel.textContent = 'Wallet verbinden'
          showError('Die Wallet hat die Verbindung beendet.')
        })
        return client
      })
      .catch(error => {
        clientPromise = undefined
        throw error
      })
  }
  return clientPromise
}

const isTrustProvider = provider => Boolean(provider && typeof provider.request === 'function' &&
  (provider.isTrust === true || provider.isTrustWallet === true))

const getTrustWalletProvider = () => {
  const namespaced = window.trustwallet?.ethereum || window.trustWallet?.ethereum
  if (isTrustProvider(namespaced)) return namespaced
  const injected = window.ethereum
  if (isTrustProvider(injected)) return injected
  const providers = injected?.providers
  return Array.isArray(providers) ? providers.find(isTrustProvider) || null : null
}

let clientWarmupPromise
const prepareWalletConnect = () => {
  if (getTrustWalletProvider() || client || clientWarmupPromise) return
  setupMessage.textContent = 'WalletConnect wird im Hintergrund vorbereitet …'
  clientWarmupPromise = getClient()
    .then(() => {
      setupMessage.textContent = 'Bereit. Klicke auf „Wallet verbinden“, um den QR-Code zu öffnen.'
    })
    .catch(() => {
      setupMessage.textContent = 'WalletConnect konnte nicht vorbereitet werden. Prüfe Netzwerk und Projektfreigabe.'
    })
    .finally(() => { clientWarmupPromise = undefined })
}

const chainName = chainId => {
  const normalized = String(chainId || '').toLowerCase()
  if (normalized === 'eip155:1' || normalized === '0x1') return 'Ethereum Mainnet'
  if (normalized.startsWith('eip155:')) return `EVM-Netzwerk ${normalized.slice(7)}`
  if (normalized.startsWith('0x')) return `EVM-Netzwerk ${Number.parseInt(normalized, 16)}`
  return 'Ethereum (EVM)'
}

const normalizedChainId = chainId => {
  if (String(chainId).startsWith('eip155:')) return String(chainId)
  if (String(chainId).startsWith('0x')) return `eip155:${Number.parseInt(chainId, 16)}`
  return 'eip155:1'
}

const formatEthBalance = value => {
  const wei = BigInt(value)
  const base = 10n ** 18n
  const whole = (wei / base).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const fraction = (wei % base).toString().padStart(18, '0').slice(0, 6).replace(/0+$/, '')
  return `${whole}${fraction ? `,${fraction}` : ''} ETH`
}

const loadBalance = async () => {
  if (!balanceAmount || !currentAddress || !currentChainId) return
  if (currentChainId !== 'eip155:1') {
    balanceAmount.textContent = 'Nur Ethereum Mainnet'
    assetAmount.textContent = 'Nur Mainnet'
    balanceNetwork.textContent = chainName(currentChainId)
    balanceStatus.textContent = 'Diese Übersicht liest den nativen ETH-Bestand nur auf Ethereum Mainnet.'
    balanceRefresh.disabled = true
    return
  }
  balanceRefresh.disabled = true
  balanceAmount.textContent = 'Wird geladen …'
  balanceNetwork.textContent = chainName(currentChainId)
  balanceStatus.textContent = 'Nur lesende Abfrage über deine verbundene Wallet …'
  try {
    let value
    if (activeConnectionMethod === 'injected' && injectedProvider) {
      value = await withTimeout(
        injectedProvider.request({ method: 'eth_getBalance', params: [currentAddress, 'latest'] }),
        20000,
        'Die Wallet-Antwort dauert zu lange.'
      )
    } else if (client && session?.topic) {
      value = await withTimeout(
        client.request({
          topic: session.topic,
          chainId: currentChainId,
          request: { method: 'eth_getBalance', params: [currentAddress, 'latest'] }
        }),
        20000,
        'Die Wallet-Antwort dauert zu lange.'
      )
    } else {
      throw new Error('Keine aktive Wallet-Verbindung.')
    }
    const formattedBalance = formatEthBalance(value)
    balanceAmount.textContent = formattedBalance
    assetAmount.textContent = formattedBalance
    balanceStatus.textContent = `${chainName(currentChainId)} · Gerade aktualisiert · Nur lesend, ohne Signatur.`
  } catch {
    balanceAmount.textContent = 'Nicht verfügbar'
    assetAmount.textContent = 'Nicht verfügbar'
    balanceStatus.textContent = 'Die Wallet hat die Guthabenabfrage nicht beantwortet. Prüfe die Wallet-Verbindung und aktualisiere erneut.'
  } finally {
    balanceRefresh.disabled = false
  }
}

const parseEthAmount = input => {
  const normalized = String(input).trim().replace(',', '.')
  if (!/^\d+(?:\.\d{1,18})?$/.test(normalized)) {
    throw new Error('Gib einen positiven ETH-Betrag mit höchstens 18 Nachkommastellen ein.')
  }
  const [whole, fraction = ''] = normalized.split('.')
  const wei = BigInt(whole) * (10n ** 18n) + BigInt((fraction + '0'.repeat(18)).slice(0, 18))
  if (wei <= 0n) throw new Error('Der ETH-Betrag muss größer als 0 sein.')
  return wei
}

const updateSendAvailability = () => {
  if (!sendButton) return
  const onMainnet = currentChainId === 'eip155:1'
  sendButton.disabled = isSending || !isConnected || !onMainnet
  if (isConnected && !onMainnet) {
    sendStatus.textContent = 'Senden ist in dieser Ansicht nur auf Ethereum Mainnet verfügbar.'
  }
}

const sendEth = async () => {
  sendTxLink.hidden = true
  if (!isConnected || !currentAddress) {
    sendStatus.textContent = 'Verbinde zuerst deine Wallet.'
    return
  }
  if (currentChainId !== 'eip155:1') {
    sendStatus.textContent = 'Senden ist nur auf Ethereum Mainnet verfügbar.'
    return
  }
  const recipient = sendToInput.value.trim()
  if (!/^0x[a-fA-F0-9]{40}$/.test(recipient)) {
    sendStatus.textContent = 'Gib eine gültige Ethereum-Empfängeradresse mit 0x und 40 Hex-Zeichen ein.'
    sendToInput.focus()
    return
  }
  let wei
  try {
    wei = parseEthAmount(sendAmountInput.value)
  } catch (error) {
    sendStatus.textContent = error.message
    sendAmountInput.focus()
    return
  }

  const transaction = {
    from: currentAddress,
    to: recipient,
    value: '0x' + wei.toString(16)
  }
  isSending = true
  sendButton.textContent = 'Warte auf Trust Wallet …'
  updateSendAvailability()
  sendStatus.textContent = 'Prüfe Empfänger, Betrag und Gebühren in Trust Wallet. Es wird nichts ohne deine Freigabe gesendet.'
  try {
    let txHash
    if (activeConnectionMethod === 'injected' && injectedProvider) {
      txHash = await withTimeout(
        injectedProvider.request({ method: 'eth_sendTransaction', params: [transaction] }),
        120000,
        'Trust Wallet hat die Anfrage nicht beantwortet.'
      )
    } else if (client && session?.topic) {
      const sessionMethods = Object.values(session.namespaces || {}).flatMap(namespace => namespace.methods || [])
      if (!sessionMethods.includes('eth_sendTransaction')) {
        throw new Error('Diese Wallet-Sitzung erlaubt noch keine ETH-Transferanfrage. Trenne sie und verbinde die Wallet neu.')
      }
      txHash = await withTimeout(
        client.request({
          topic: session.topic,
          chainId: currentChainId,
          request: { method: 'eth_sendTransaction', params: [transaction] }
        }),
        120000,
        'Trust Wallet hat die Anfrage nicht beantwortet.'
      )
    } else {
      throw new Error('Keine aktive Wallet-Verbindung.')
    }
    if (typeof txHash !== 'string' || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      throw new Error('Trust Wallet hat keinen gültigen Transaktions-Hash zurückgegeben.')
    }
    sendTxLink.href = 'https://etherscan.io/tx/' + txHash
    sendTxLink.hidden = false
    sendStatus.textContent = 'Die Wallet hat die Anfrage angenommen. Die Netzwerkbestätigung kann noch ausstehen.'
  } catch (error) {
    const denied = error?.code === 4001 || /user rejected|rejected by user|request rejected/i.test(String(error?.message || ''))
    sendStatus.textContent = denied
      ? 'Du hast die Anfrage in Trust Wallet abgelehnt. Es wurde nichts gesendet.'
      : (error?.message || 'Die Wallet konnte die ETH-Transferanfrage nicht starten.')
  } finally {
    isSending = false
    sendButton.textContent = 'In Trust Wallet prüfen'
    updateSendAvailability()
  }
}

const resetQr = () => {
  uri = ''
  qrImg.removeAttribute('src')
  openWalletLink.hidden = true
  openWalletLink.removeAttribute('href')
  copyBtn.disabled = true
}

const removeInjectedListeners = () => {
  if (!injectedProvider || !injectedHandlers) return
  injectedProvider.removeListener?.('accountsChanged', injectedHandlers.accountsChanged)
  injectedProvider.removeListener?.('chainChanged', injectedHandlers.chainChanged)
  injectedHandlers = undefined
}

const recordConnection = async ({ address, chainId, method }) => {
  if (!consentCheckbox.checked) {
    syncStatus.textContent = 'Wallet verbunden. Ohne deine Zustimmung wurden keine Verbindungsdaten gespeichert.'
    return
  }
  if (!dashboard) {
    syncStatus.textContent = 'Wallet verbunden. Supabase ist nicht eingerichtet; es wurden keine Verbindungsdaten gespeichert.'
    return
  }
  syncStatus.textContent = 'Dashboard-Eintrag wird gespeichert …'
  try {
    const { error } = await dashboard.from('wallet_connections').insert({
      wallet_address: address.toLowerCase(),
      chain_id: normalizedChainId(chainId),
      connection_method: method,
      consented_at: new Date().toISOString()
    })
    syncStatus.textContent = error
      ? 'Wallet verbunden, aber der Dashboard-Eintrag konnte nicht gespeichert werden. Bitte Betreiber informieren.'
      : 'Mit deiner Zustimmung im privaten Dashboard gespeichert.'
  } catch {
    syncStatus.textContent = 'Wallet verbunden, aber Supabase war nicht erreichbar. Es wurde kein Dashboard-Eintrag gespeichert.'
  }
}

const showConnected = async (address, chainId, method) => {
  currentAddress = address
  currentChainId = normalizedChainId(chainId)
  activeConnectionMethod = method
  accountEl.textContent = address
  receiveAddress.textContent = address
  activityLink.href = `https://etherscan.io/address/${address}`
  receiveStatus.textContent = 'QR-Code für die öffentliche Adresse auf Ethereum Mainnet.'
  try {
    receiveQr.src = await QRCode.toDataURL(address, { width: 440, margin: 1, errorCorrectionLevel: 'Q' })
  } catch {
    receiveStatus.textContent = 'QR-Code konnte nicht erstellt werden. Du kannst die Adresse unten kopieren.'
  }
  connectedStatus.textContent = `${method === 'injected' ? 'Trust Wallet' : 'WalletConnect'} · ${chainName(chainId)}`
  connectPanel.hidden = true
  connectedArea.hidden = false
  sendCard.hidden = true
  receiveCard.hidden = true
  qrArea.hidden = true
  isConnected = true
  connectLabel.textContent = 'Wallet verbunden'
  sendToInput.value = ''
  sendAmountInput.value = ''
  sendTxLink.hidden = true
  sendStatus.textContent = currentChainId === 'eip155:1'
    ? 'Ethereum Mainnet · Transfers werden nur nach Bestätigung in Trust Wallet gesendet.'
    : 'Senden ist in dieser Ansicht nur auf Ethereum Mainnet verfügbar.'
  updateSendAvailability()
  await recordConnection({ address, chainId, method })
  void loadBalance()
}

const connectWithTrustExtension = async provider => {
  injectedProvider = provider
  statusEl.textContent = 'Trust Wallet erkannt. Bestätige die Kontofreigabe in der Erweiterung …'
  const accounts = await withTimeout(provider.request({ method: 'eth_requestAccounts' }), 120000,
    'Trust Wallet hat die Verbindungsanfrage nicht beantwortet.')
  if (!Array.isArray(accounts) || !accounts[0]) throw new Error('Trust Wallet hat kein Konto freigegeben.')

  let chainId = '0x1'
  try { chainId = await provider.request({ method: 'eth_chainId' }) || '0x1' } catch { /* Optional display info only. */ }
  const handlers = {
    accountsChanged: async nextAccounts => {
      if (!Array.isArray(nextAccounts) || !nextAccounts[0]) {
        isConnected = false
        currentAddress = ''
        connectedArea.hidden = true
        connectPanel.hidden = false
        connectLabel.textContent = 'Erneut verbinden'
        showError('Die Wallet hat die Kontofreigabe zurückgezogen.')
        return
      }
      if (nextAccounts[0].toLowerCase() !== currentAddress.toLowerCase()) await showConnected(nextAccounts[0], chainId, 'injected')
    },
    chainChanged: nextChainId => {
      currentChainId = normalizedChainId(nextChainId)
      connectedStatus.textContent = `Trust Wallet · ${chainName(nextChainId)}`
      updateSendAvailability()
      void loadBalance()
    }
  }
  provider.on?.('accountsChanged', handlers.accountsChanged)
  provider.on?.('chainChanged', handlers.chainChanged)
  injectedHandlers = handlers
  await showConnected(accounts[0], chainId, 'injected')
}

const connectWithWalletConnect = async () => {
  qrArea.hidden = false
  connectedArea.hidden = true
  resetQr()
  statusEl.textContent = '1/3 · Sichere WalletConnect-Verbindung wird vorbereitet …'
  const activeClient = await getClient()
  statusEl.textContent = '2/3 · Verbindung wird erstellt …'
  const result = await withTimeout(activeClient.connect({
    optionalNamespaces: {
      eip155: { chains: ['eip155:1'], methods: ['eth_accounts', 'eth_getBalance', 'eth_sendTransaction'], events: ['chainChanged', 'accountsChanged'] }
    }
  }), 25000, 'WalletConnect konnte keine Relay-Verbindung herstellen. Prüfe Netzwerk und Domain-Freigabe.')
  uri = result.uri || ''
  if (!uri) throw new Error('WalletConnect hat keinen Verbindungslink erzeugt.')

  qrImg.src = await QRCode.toDataURL(uri, { width: 320, margin: 3, errorCorrectionLevel: 'M' })
  openWalletLink.href = `https://link.trustwallet.com/wc?uri=${encodeURIComponent(uri)}`
  openWalletLink.hidden = false
  copyBtn.disabled = false
  statusEl.textContent = 'Öffne Trust Wallet auf einem zweiten Gerät, tippe auf „Scannen“, erfasse diesen QR-Code und bestätige die Verbindungsanfrage in der App.'
  connectLabel.textContent = 'Warte auf Bestätigung …'

  session = await withTimeout(result.approval(), approvalTimeoutMs,
    'Es ist keine Wallet-Bestätigung eingegangen. Erstelle einen neuen QR-Code und versuche es erneut.')
  const accounts = Object.values(session.namespaces || {}).flatMap(namespace => namespace.accounts || [])
  const account = accounts.find(value => value.startsWith('eip155:'))
  if (!account) throw new Error('Die Verbindung wurde bestätigt, aber es wurde kein EVM-Konto freigegeben.')
  const [namespace, chain, address] = account.split(':')
  await showConnected(address, `${namespace}:${chain}`, 'walletconnect')
}

consentCheckbox.addEventListener('change', () => {
  updateConnectAvailability()
  if (consentCheckbox.checked) prepareWalletConnect()
})
connectBtn.addEventListener('click', async () => {
  if (isConnected || isBusy) return
  isBusy = true
  updateConnectAvailability()
  showError('')
  connectLabel.textContent = 'Wird vorbereitet …'
  connectedArea.hidden = true
  isConnected = false
  try {
    const trustProvider = getTrustWalletProvider()
    if (trustProvider) await connectWithTrustExtension(trustProvider)
    else await connectWithWalletConnect()
  } catch (error) {
    const message = String(error?.message || '')
    const denied = error?.code === 4001 || /user rejected|rejected by user|request rejected/i.test(message)
    if (uri) {
      resetQr()
      qrArea.hidden = true
    }
    showError(denied
      ? 'Die Wallet hat die Verbindungsanfrage abgelehnt. Wähle in der Wallet „Verbinden“ oder „Approve“; es wird keine Transaktion ausgeführt.'
      : (message || 'Verbindung fehlgeschlagen oder abgebrochen.'))
    statusEl.textContent = denied
      ? 'Die Wallet hat abgelehnt. Für einen neuen Versuch erstelle einen frischen QR-Code.'
      : 'Es wurde keine Wallet-Verbindung hergestellt.'
    connectLabel.textContent = 'Erneut versuchen'
  } finally {
    isBusy = false
    updateConnectAvailability()
  }
})

balanceRefresh.addEventListener('click', loadBalance)
sendButton.addEventListener('click', sendEth)
sendQuickAction.addEventListener('click', () => {
  receiveCard.hidden = true
  sendCard.hidden = false
  sendCard.scrollIntoView({ behavior: 'smooth', block: 'start' })
})
receiveQuickAction.addEventListener('click', () => {
  sendCard.hidden = true
  receiveCard.hidden = false
  receiveCard.scrollIntoView({ behavior: 'smooth', block: 'start' })
})
copyAddressButton.addEventListener('click', async () => {
  if (!currentAddress) return
  try {
    await navigator.clipboard.writeText(currentAddress)
    receiveStatus.textContent = 'Öffentliche Wallet-Adresse kopiert.'
  } catch {
    receiveStatus.textContent = 'Kopieren nicht möglich. Markiere die Adresse und kopiere sie manuell.'
  }
})

copyBtn.addEventListener('click', async () => {
  if (!uri) return
  try {
    await navigator.clipboard.writeText(uri)
    statusEl.textContent = 'WalletConnect-Link kopiert.'
  } catch { showError('Kopieren nicht möglich. Bitte QR-Code scannen oder Trust Wallet öffnen.') }
})

disconnectBtn.addEventListener('click', async () => {
  try {
    if (client && session) {
      await client.disconnect({ topic: session.topic, reason: { code: 6000, message: 'User disconnected' } })
    }
    removeInjectedListeners()
    injectedProvider = undefined
    session = undefined
    isConnected = false
    currentAddress = ''
    currentChainId = ''
    activeConnectionMethod = ''
    sendToInput.value = ''
    sendAmountInput.value = ''
    sendStatus.textContent = 'Verbinde deine Wallet, um einen Transfer vorzubereiten.'
    sendTxLink.hidden = true
    updateSendAvailability()
    balanceAmount.textContent = '— ETH'
    balanceNetwork.textContent = 'Nicht verbunden'
    balanceStatus.textContent = 'Verbinde deine Wallet, um dein Guthaben zu sehen.'
    connectedArea.hidden = true
    connectPanel.hidden = false
    sendCard.hidden = true
    receiveCard.hidden = true
    receiveQr.removeAttribute('src')
    receiveAddress.textContent = '—'
    activityLink.removeAttribute('href')
    qrArea.hidden = true
    resetQr()
    connectLabel.textContent = 'Wallet verbinden'
  } catch (error) { showError(error?.message || 'Trennen fehlgeschlagen.') }
})

const isStandaloneApp = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  deferredInstallPrompt = event
  installButton.textContent = 'Jetzt installieren'
})

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = undefined
  installButton.hidden = true
  installStatus.textContent = 'Walletblick ist installiert.'
})

installButton.addEventListener('click', async () => {
  if (isStandaloneApp()) {
    installStatus.textContent = 'Walletblick läuft bereits als App.'
    installButton.hidden = true
    return
  }
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt()
      const choice = await deferredInstallPrompt.userChoice
      installStatus.textContent = choice.outcome === 'accepted'
        ? 'Walletblick wird installiert.'
        : 'Installation abgebrochen. Du kannst sie später erneut starten.'
      deferredInstallPrompt = undefined
    } catch {
      installStatus.textContent = 'Öffne das Browsermenü und wähle „App installieren“.'
    }
    return
  }
  const isAppleMobile = /iphone|ipad|ipod/i.test(navigator.userAgent)
  installStatus.textContent = isAppleMobile
    ? 'Tippe in Safari auf „Teilen“ und wähle „Zum Home-Bildschirm“.'
    : 'Öffne das Browsermenü und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.'
})

if (isStandaloneApp()) {
  installButton.hidden = true
  installStatus.textContent = 'Walletblick läuft als App.'
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { scope: './' }).catch(() => {
      installStatus.textContent = 'Die App bleibt online nutzbar; Offline-Hinweise konnten nicht aktiviert werden.'
    })
  }, { once: true })
}

updateConnectAvailability()
if (consentCheckbox.checked) prepareWalletConnect()
