const dialog = document.querySelector('#payment-dialog')
const paymentForm = document.querySelector('#payment-form')
const dialogTitle = document.querySelector('#dialog-title')
const dialogEyebrow = document.querySelector('#dialog-eyebrow')
const dialogHelp = document.querySelector('#dialog-help')
const dialogResult = document.querySelector('#dialog-result')
const paymentSubmit = document.querySelector('#payment-submit')
const amountInput = document.querySelector('#payment-amount')
const methodSelect = document.querySelector('#payment-method')
let currentAction = 'deposit'

const openDialog = action => {
  currentAction = action
  const isDeposit = action === 'deposit'
  dialogTitle.textContent = isDeposit ? 'Einzahlung' : 'Auszahlung'
  dialogEyebrow.textContent = isDeposit ? 'DEMO-EINZAHLUNG' : 'DEMO-AUSZAHLUNG'
  dialogHelp.textContent = isDeposit
    ? 'In einer Produktivversion müsste hier ein zugelassener Zahlungsdienstleister oder Kryptowerte-Dienstleister eingebunden werden.'
    : 'In einer Produktivversion würden Identität, verfügbarer Saldo, Zielkonto und Auszahlungsregeln serverseitig geprüft.'
  paymentSubmit.innerHTML = isDeposit ? 'Demo-Einzahlung ansehen <span>→</span>' : 'Demo-Auszahlung ansehen <span>→</span>'
  dialogResult.textContent = ''
  paymentForm.reset()
  dialog.showModal()
  amountInput.focus()
}

document.querySelectorAll('[data-open-dialog]').forEach(button => {
  button.addEventListener('click', () => openDialog(button.dataset.openDialog))
})

document.querySelectorAll('[data-close-dialog]').forEach(button => {
  button.addEventListener('click', () => dialog.close())
})

dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
})

paymentForm.addEventListener('submit', event => {
  event.preventDefault()
  const amount = Number(amountInput.value)
  if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
    dialogResult.textContent = 'Bitte gib einen Demo-Betrag zwischen 10 € und 100.000 € ein.'
    return
  }
  const formattedAmount = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(amount)
  const method = methodSelect.value
  const action = currentAction === 'deposit' ? 'Einzahlung' : 'Auszahlung'
  dialogResult.textContent = 'Demo abgeschlossen: ' + action + ' über ' + formattedAmount + ' (' + method + '). Es wurde keine Anfrage an einen Zahlungsdienst gesendet und kein Geld bewegt.'
  dialogResult.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
})
