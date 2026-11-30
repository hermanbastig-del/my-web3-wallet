import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, isSupabaseConfigured } from './supabase-config.js'

const setupPanel = document.querySelector('#setup-panel')
const loginPanel = document.querySelector('#login-panel')
const dashboardPanel = document.querySelector('#dashboard-panel')
const loginForm = document.querySelector('#login-form')
const loginButton = document.querySelector('#login-button')
const loginMessage = document.querySelector('#login-message')
const dataMessage = document.querySelector('#data-message')
const rowsContainer = document.querySelector('#rows')
const emptyState = document.querySelector('#empty-state')
const filterInput = document.querySelector('#filter')
const updatedAt = document.querySelector('#updated-at')
const rowCount = document.querySelector('#row-count')

if (!isSupabaseConfigured) {
  setupPanel.hidden = false
} else {
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  let connectionRows = []
  let refreshTimer

  const renderRows = () => {
    const query = filterInput.value.trim().toLowerCase()
    const visibleRows = connectionRows.filter(row => row.wallet_address.toLowerCase().includes(query))
    rowsContainer.replaceChildren()
    for (const row of visibleRows) {
      const tr = document.createElement('tr')
      const addressCell = document.createElement('td')
      addressCell.className = 'address-cell'
      addressCell.textContent = row.wallet_address
      const copyButton = document.createElement('button')
      copyButton.className = 'copy-button'
      copyButton.type = 'button'
      copyButton.textContent = 'Kopieren'
      copyButton.setAttribute('aria-label', `Adresse ${row.wallet_address} kopieren`)
      copyButton.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(row.wallet_address); copyButton.textContent = 'Kopiert' }
        catch { copyButton.textContent = 'Nicht möglich' }
      })
      addressCell.append(copyButton)

      const networkCell = document.createElement('td')
      networkCell.textContent = row.chain_id === 'eip155:1' ? 'Ethereum Mainnet' : row.chain_id
      networkCell.className = 'network-tag'
      const methodCell = document.createElement('td')
      const methodTag = document.createElement('span')
      methodTag.className = 'method-tag'
      methodTag.textContent = row.connection_method === 'walletconnect' ? 'WalletConnect QR' : 'Trust Wallet'
      methodCell.append(methodTag)
      const timeCell = document.createElement('td')
      timeCell.textContent = new Intl.DateTimeFormat('de-DE', {
        dateStyle: 'medium', timeStyle: 'short'
      }).format(new Date(row.connected_at))
      tr.append(addressCell, networkCell, methodCell, timeCell)
      rowsContainer.append(tr)
    }
    rowCount.textContent = `${visibleRows.length} ${visibleRows.length === 1 ? 'Eintrag' : 'Einträge'}`
    emptyState.hidden = visibleRows.length !== 0
  }

  const loadConnections = async () => {
    dataMessage.textContent = ''
    const { data, error } = await supabase.from('wallet_connections')
      .select('id,wallet_address,chain_id,connection_method,connected_at')
      .order('connected_at', { ascending: false })
      .limit(500)
    if (error) {
      dataMessage.textContent = error.code === '42501'
        ? 'Kein Dashboard-Zugriff. Prüfe, ob dein Supabase-Admin-Konto in wallet_dashboard_admins freigegeben ist.'
        : 'Einträge konnten nicht geladen werden. Prüfe Supabase-Verbindung und Tabellenrichtlinien.'
      return
    }
    connectionRows = data || []
    document.querySelector('#metric-total').textContent = String(connectionRows.length)
    document.querySelector('#metric-wallets').textContent = String(new Set(connectionRows.map(row => row.wallet_address.toLowerCase())).size)
    const today = new Date()
    const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
    document.querySelector('#metric-today').textContent = String(connectionRows.filter(row => new Date(row.connected_at).getTime() >= dayStart).length)
    updatedAt.textContent = `Stand ${new Intl.DateTimeFormat('de-DE', { timeStyle: 'medium' }).format(new Date())} · Aktualisierung alle 15 Sekunden`
    renderRows()
  }

  const setSignedIn = async signedIn => {
    loginPanel.hidden = signedIn
    dashboardPanel.hidden = !signedIn
    if (signedIn) {
      await loadConnections()
      clearInterval(refreshTimer)
      refreshTimer = setInterval(loadConnections, 15000)
    } else {
      clearInterval(refreshTimer)
    }
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault()
    loginMessage.textContent = ''
    loginButton.disabled = true
    loginButton.firstChild.textContent = 'Anmeldung läuft …'
    const formData = new FormData(loginForm)
    const { error } = await supabase.auth.signInWithOtp({
      email: String(formData.get('email')).trim().toLowerCase(),
      options: { emailRedirectTo: window.location.href, shouldCreateUser: true }
    })
    if (error) loginMessage.textContent = 'Der Einmal-Link konnte nicht gesendet werden. Prüfe E-Mail-Einstellungen und Adresse.'
    else loginMessage.textContent = 'Einmal-Link angefordert. Prüfe dein E-Mail-Postfach und öffne den Link auf diesem Gerät.'
    loginButton.disabled = false
    loginButton.firstChild.textContent = 'Einmal-Link senden '
  })

  document.querySelector('#logout').addEventListener('click', async () => {
    await supabase.auth.signOut()
    await setSignedIn(false)
  })
  document.querySelector('#refresh').addEventListener('click', loadConnections)
  filterInput.addEventListener('input', renderRows)
  supabase.auth.onAuthStateChange((_event, session) => { void setSignedIn(Boolean(session)) })
  supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)))
}
