const API = {
  bitcoin: "https://mempool.space/api",
  ethereum: "https://eth.blockscout.com/api/v2"
};
const EXPLORER = {
  bitcoin: "https://mempool.space/address/",
  ethereum: "https://eth.blockscout.com/address/"
};
const ETHEREUM_USDT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const WATCHLIST_KEY = "chainscope_watchlist";
const WATCHLIST_LIMIT = 25;

const $ = selector => document.querySelector(selector);
const form = $("#lookup-form");
const networkInput = $("#network");
const addressInput = $("#address");
const button = $("#search-button");
const statusBox = $("#status");
const results = $("#results");
const listRoot = $("#watchlist-list");
const emptyList = $("#watchlist-empty");
const refreshButton = $("#refresh-all");
const telegram = window.Telegram?.WebApp || null;
let watchlist = [];

const htmlSafe = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[char]));

const itemId = (network, address) => network + "-" + address.toLowerCase().replace(/[^a-z0-9]/g, "");

function showStatus(message, type = "") {
  statusBox.textContent = message;
  statusBox.className = "status " + type;
  statusBox.hidden = !message;
}

function validateAddress(network, address) {
  if (network === "bitcoin") {
    return /^(bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(address);
  }
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

async function getJSON(url) {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) {
    if (response.status === 404) throw new Error("Adresse beim Explorer nicht gefunden.");
    if (response.status === 429) throw new Error("Explorer-Rate-Limit erreicht. Bitte später erneut aktualisieren.");
    throw new Error("Explorer-API antwortet mit HTTP " + response.status + ".");
  }
  return response.json();
}

const sumStats = (stats, key) =>
  BigInt(stats?.chain_stats?.[key] || 0) + BigInt(stats?.mempool_stats?.[key] || 0);

function formatUnits(raw, decimals, maxFraction = 8) {
  const value = BigInt(raw || 0);
  const scale = 10n ** BigInt(decimals);
  const whole = value / scale;
  const fractional = (value % scale).toString().padStart(decimals, "0").slice(0, maxFraction).replace(/0+$/, "");
  return fractional ? whole.toLocaleString("de-DE") + "," + fractional : whole.toLocaleString("de-DE");
}

function shortHash(hash) {
  return hash ? hash.slice(0, 10) + "…" + hash.slice(-7) : "Unbekannt";
}

function findEthereumUsdt(tokens) {
  return tokens.find(item =>
    String(item.token?.address_hash || item.token?.address || "").toLowerCase() === ETHEREUM_USDT
  ) || null;
}

async function getEthereumTokens(address) {
  try {
    const tokens = await getJSON(API.ethereum + "/addresses/" + encodeURIComponent(address) + "/token-balances");
    if (!Array.isArray(tokens)) throw new Error("Ungültige Token-Antwort vom Explorer.");
    return { tokens, error: "" };
  } catch (error) {
    return { tokens: [], error: error.message || "Token-Daten derzeit nicht erreichbar." };
  }
}

function initTelegram() {
  if (!telegram) return;
  telegram.ready();
  telegram.expand();
  document.body.classList.add("telegram-mini-app");
  $("#miniapp-status").textContent = "TELEGRAM MINI APP";
  const params = telegram.themeParams || {};
  if (params.bg_color) document.documentElement.style.setProperty("--telegram-bg", params.bg_color);
  if (params.text_color) document.documentElement.style.setProperty("--telegram-text", params.text_color);
}

function cloudGet(key) {
  const cloud = telegram?.CloudStorage;
  if (!cloud?.getItem) return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      cloud.getItem(key, (error, value) => resolve(error ? null : value || null));
    } catch {
      resolve(null);
    }
  });
}

function cloudSet(key, value) {
  const cloud = telegram?.CloudStorage;
  if (!cloud?.setItem) return Promise.resolve();
  return new Promise(resolve => {
    try {
      cloud.setItem(key, value, () => resolve());
    } catch {
      resolve();
    }
  });
}

function cleanWatchlist(items) {
  if (!Array.isArray(items)) return [];
  const cleaned = [];
  for (const item of items) {
    if (!item || !["bitcoin", "ethereum"].includes(item.network) || typeof item.address !== "string") continue;
    const address = item.address.trim();
    if (!validateAddress(item.network, address)) continue;
    if (cleaned.some(entry => entry.network === item.network && entry.address.toLowerCase() === address.toLowerCase())) continue;
    cleaned.push({ network: item.network, address });
  }
  return cleaned.slice(0, WATCHLIST_LIMIT);
}

async function loadWatchlist() {
  let stored = await cloudGet(WATCHLIST_KEY);
  if (!stored) {
    try {
      stored = localStorage.getItem(WATCHLIST_KEY);
    } catch {
      stored = null;
    }
  }
  try {
    watchlist = cleanWatchlist(JSON.parse(stored || "[]"));
  } catch {
    watchlist = [];
  }
  renderWatchlist();
}

async function saveWatchlist() {
  const serialized = JSON.stringify(watchlist);
  try {
    localStorage.setItem(WATCHLIST_KEY, serialized);
  } catch {}
  await cloudSet(WATCHLIST_KEY, serialized);
}

function renderWatchlist() {
  $("#watchlist-count").textContent = watchlist.length + " / " + WATCHLIST_LIMIT;
  emptyList.hidden = watchlist.length > 0;
  listRoot.innerHTML = watchlist.map(item => {
    const key = itemId(item.network, item.address);
    const isBitcoin = item.network === "bitcoin";
    const coin = isBitcoin ? "₿" : "◆";
    const name = isBitcoin ? "Bitcoin Mainnet" : "Ethereum Mainnet";
    const usdtRow = isBitcoin ? "" :
      '<div class="watch-token-balance" id="usdt-' + key + '"><span>USDT · ERC-20</span><strong id="usdt-amount-' + key + '">Lädt…</strong></div>';
    return '<article class="watch-card" data-wallet="' + key + '">' +
      '<div class="watch-card-top"><span class="watch-coin ' + item.network + '">' + coin + '</span><b>' + name + '</b>' +
      '<button type="button" class="remove-wallet" data-remove="' + key + '" aria-label="Adresse aus der Watchlist entfernen">×</button></div>' +
      '<code class="watch-address" title="' + htmlSafe(item.address) + '">' + htmlSafe(shortHash(item.address)) + '</code>' +
      '<div class="watch-balance" id="balance-' + key + '"><span class="loading"></span> Lädt…</div>' +
      usdtRow +
      '<div class="watch-card-foot"><span class="watch-tx-count" id="count-' + key + '">Noch nicht aktualisiert</span>' +
      '<button type="button" class="details-button" data-details="' + key + '">Details ↗</button></div>' +
      '<div class="watch-error" id="error-' + key + '" hidden></div></article>';
  }).join("");
}

async function addToWatchlist(network, address) {
  if (!validateAddress(network, address)) {
    showStatus(network === "bitcoin"
      ? "Bitte eine gültige Bitcoin-Adresse eingeben."
      : "Bitte eine gültige Ethereum-Adresse (0x + 40 Hex-Zeichen) eingeben.", "error");
    addressInput.focus();
    return false;
  }
  if (watchlist.some(item => item.network === network && item.address.toLowerCase() === address.toLowerCase())) {
    showStatus("Diese Adresse steht bereits in deiner Watchlist.", "success");
    return true;
  }
  if (watchlist.length >= WATCHLIST_LIMIT) {
    showStatus("Die Watchlist ist auf " + WATCHLIST_LIMIT + " Adressen begrenzt.", "error");
    return false;
  }
  watchlist.unshift({ network, address });
  await saveWatchlist();
  renderWatchlist();
  showStatus("Adresse hinzugefügt. Öffentliche Daten werden geladen.", "success");
  return true;
}

function updateCard(item, { balance, count, usdt, tokenError, error }) {
  const key = itemId(item.network, item.address);
  const balanceNode = $("#balance-" + key);
  const countNode = $("#count-" + key);
  const errorNode = $("#error-" + key);
  if (!balanceNode) return;

  if (error) {
    balanceNode.textContent = "Nicht verfügbar";
    countNode.textContent = "Aktualisierung fehlgeschlagen";
    const usdtNode = $("#usdt-amount-" + key);
    if (usdtNode) usdtNode.textContent = "Nicht verfügbar";
    errorNode.textContent = error;
    errorNode.hidden = false;
    return;
  }

  balanceNode.textContent = balance;
  countNode.textContent = Number(count || 0).toLocaleString("de-DE") + " Transaktionen";
  const usdtNode = $("#usdt-amount-" + key);
  if (usdtNode) usdtNode.textContent = tokenError ? "Nicht verfügbar" : usdt + " USDT";
  errorNode.textContent = tokenError ? "ETH geladen; USDT: " + tokenError : "";
  errorNode.hidden = !tokenError;
}

async function refreshOne(item) {
  try {
    if (item.network === "bitcoin") {
      const stats = await getJSON(API.bitcoin + "/address/" + encodeURIComponent(item.address));
      const sats = sumStats(stats, "funded_txo_sum") - sumStats(stats, "spent_txo_sum");
      updateCard(item, {
        balance: formatUnits(sats, 8) + " BTC",
        count: sumStats(stats, "tx_count")
      });
      return;
    }

    const [details, tokenResult] = await Promise.all([
      getJSON(API.ethereum + "/addresses/" + encodeURIComponent(item.address)),
      getEthereumTokens(item.address)
    ]);
    const usdt = findEthereumUsdt(tokenResult.tokens);
    updateCard(item, {
      balance: formatUnits(details.coin_balance || "0", 18, 6) + " ETH",
      count: details.transaction_count ?? 0,
      usdt: formatUnits(usdt?.value || "0", 6, 6),
      tokenError: tokenResult.error
    });
  } catch (error) {
    updateCard(item, { error: error.message || "Explorer-Anfrage fehlgeschlagen." });
  }
}

async function refreshWatchlist(showEmptyMessage = true) {
  if (!watchlist.length) {
    if (showEmptyMessage) showStatus("Füge zuerst eine konkrete Adresse zur Watchlist hinzu.");
    return;
  }
  refreshButton.disabled = true;
  refreshButton.innerHTML = '<span class="loading"></span> Aktualisiere…';
  try {
    await runLimited(watchlist, 3, refreshOne);
  } finally {
    refreshButton.disabled = false;
    refreshButton.innerHTML = '<span aria-hidden="true">↻</span> Aktualisieren';
  }
}

async function runLimited(items, limit, task) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await task(items[index]);
    }
  });
  await Promise.all(workers);
}

function setSummary({ network, address, balance, txCount, secondaryLabel, secondaryValue, secondaryCaption }) {
  const isBitcoin = network === "bitcoin";
  $("#result-network").textContent = isBitcoin ? "BITCOIN MAINNET" : "ETHEREUM MAINNET";
  $("#result-address").textContent = address;
  $("#address-mark").textContent = isBitcoin ? "₿" : "◆";
  $("#native-label").textContent = isBitcoin ? "BTC-GUTHABEN" : "ETH-GUTHABEN";
  $("#native-balance").textContent = balance;
  $("#tx-count").textContent = Number(txCount || 0).toLocaleString("de-DE");
  $("#asset-label").textContent = secondaryLabel;
  $("#secondary-value").textContent = secondaryValue;
  $("#secondary-caption").textContent = secondaryCaption;
  $("#explorer-link").href = EXPLORER[network] + encodeURIComponent(address);
}

function renderBitcoin(address, stats, txs) {
  const all = sumStats(stats, "funded_txo_sum") - sumStats(stats, "spent_txo_sum");
  const count = sumStats(stats, "tx_count");
  const pending = all - (BigInt(stats.chain_stats?.funded_txo_sum || 0) - BigInt(stats.chain_stats?.spent_txo_sum || 0));
  setSummary({
    network: "bitcoin",
    address,
    balance: formatUnits(all, 8) + " BTC",
    txCount: count,
    secondaryLabel: "BTC UNBESTÄTIGT",
    secondaryValue: formatUnits(pending, 8) + " BTC",
    secondaryCaption: "Im Mempool"
  });
  $("#tokens-section").hidden = true;
  $("#transactions").innerHTML = txs.length ? txs.map(tx => {
    const incoming = tx.vout?.some(out => out.scriptpubkey_address === address);
    const outgoing = tx.vin?.some(input => input.prevout?.scriptpubkey_address === address);
    const direction = outgoing ? "Gesendet" : incoming ? "Empfangen" : "Aktivität";
    const date = tx.status?.block_time
      ? new Date(tx.status.block_time * 1000).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })
      : "Unbestätigt";
    const status = tx.status?.confirmed ? "Bestätigt" : "Ausstehend";
    const klass = tx.status?.confirmed ? "" : " pending";
    const value = (tx.vout || []).filter(out => out.scriptpubkey_address === address)
      .reduce((total, out) => total + BigInt(out.value || 0), 0n);
    return '<div class="tx-row"><div class="tx-main"><span class="tx-icon ' +
      (incoming && !outgoing ? "in" : outgoing ? "out" : "") + '">' +
      (incoming && !outgoing ? "↓" : outgoing ? "↑" : "↔") + '</span><div><a class="tx-link" href="https://mempool.space/tx/' +
      encodeURIComponent(tx.txid) + '" target="_blank" rel="noopener noreferrer">' + htmlSafe(shortHash(tx.txid)) +
      '</a><div class="tx-direction">' + direction + '</div></div></div><span class="tx-status' + klass + '">' +
      status + '</span><span class="tx-date">' + date + '</span><span class="tx-amount">' +
      formatUnits(value, 8) + ' BTC</span></div>';
  }).join("") : '<div class="empty-row">Keine Transaktionen in der Explorer-Antwort gefunden.</div>';
  $("#tx-period").textContent = txs.length + " angezeigt";
}

function renderEthereum(address, details, txs, tokens, tokenError) {
  const usdt = findEthereumUsdt(tokens);
  setSummary({
    network: "ethereum",
    address,
    balance: formatUnits(details.coin_balance || "0", 18, 6) + " ETH",
    txCount: details.transaction_count ?? txs.items?.length ?? 0,
    secondaryLabel: "USDT-GUTHABEN",
    secondaryValue: tokenError ? "Nicht verfügbar" : formatUnits(usdt?.value || "0", 6, 6) + " USDT",
    secondaryCaption: tokenError ? "Token-Daten derzeit nicht erreichbar" : "Tether USD · ERC-20 · Ethereum Mainnet"
  });

  $("#tokens-section").hidden = false;
  $("#token-count").textContent = tokens.length;
  const orderedTokens = tokens.slice().sort((left, right) =>
    Number(Boolean(findEthereumUsdt([right]))) - Number(Boolean(findEthereumUsdt([left])))
  );
  $("#tokens-list").innerHTML = tokenError
    ? '<div class="empty-row">Token-Bestände konnten nicht geladen werden.</div>'
    : orderedTokens.length ? orderedTokens.slice(0, 30).map(item => {
    const token = item.token || {};
    const isUsdt = String(token.address_hash || token.address || "").toLowerCase() === ETHEREUM_USDT;
    const symbol = isUsdt ? "USDT" : token.symbol || "TOKEN";
    const name = isUsdt ? "Tether USD" : token.name || "Unbenannter Token";
    const decimals = isUsdt ? 6 : Math.min(Math.max(Number(token.decimals) || 0, 0), 36);
    const amount = formatUnits(item.value || 0, decimals, 6);
    const tokenAddress = isUsdt ? ETHEREUM_USDT : token.address_hash || "";
    return '<div class="token-row"><div class="token-name">' + htmlSafe(name) +
      '<small>' + htmlSafe(symbol) + " · " + htmlSafe(shortHash(tokenAddress)) +
      '</small></div><div class="token-balance">' + amount + " " + htmlSafe(symbol) + "</div></div>";
  }).join("") : '<div class="empty-row">Keine Token-Bestände gemeldet.</div>';

  $("#transactions").innerHTML = (txs.items || []).length ? txs.items.slice(0, 20).map(tx => {
    const from = tx.from?.hash?.toLowerCase() === address.toLowerCase();
    const direction = from ? "Gesendet" : "Empfangen";
    const date = tx.timestamp
      ? new Date(tx.timestamp).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })
      : "Unbekannt";
    const ok = tx.status === "ok" || tx.status === "success";
    const amount = formatUnits(tx.value || 0, 18, 6);
    const otherAddress = from ? tx.to?.hash : tx.from?.hash;
    return '<div class="tx-row"><div class="tx-main"><span class="tx-icon ' +
      (from ? "out" : "in") + '">' + (from ? "↑" : "↓") +
      '</span><div><a class="tx-link" href="https://eth.blockscout.com/tx/' +
      encodeURIComponent(tx.hash) + '" target="_blank" rel="noopener noreferrer">' + htmlSafe(shortHash(tx.hash)) +
      '</a><div class="tx-direction">' + direction + " · " + htmlSafe(shortHash(otherAddress)) +
      '</div></div></div><span class="tx-status' + (ok ? "" : " pending") + '">' +
      (ok ? "Erfolgreich" : "Status prüfen") + '</span><span class="tx-date">' + date +
      '</span><span class="tx-amount">' + amount + " ETH</span></div>";
  }).join("") : '<div class="empty-row">Keine Transaktionen in der Explorer-Antwort gefunden.</div>';
  $("#tx-period").textContent = (txs.items?.length || 0) + " angezeigt";
}

async function lookup(network, address) {
  if (!validateAddress(network, address)) {
    showStatus(network === "bitcoin"
      ? "Bitte eine gültige Bitcoin-Adresse eingeben."
      : "Bitte eine gültige Ethereum-Adresse (0x + 40 Hex-Zeichen) eingeben.", "error");
    addressInput.focus();
    return;
  }

  button.disabled = true;
  button.innerHTML = '<span class="loading"></span><span>Lädt…</span>';
  showStatus("Öffentliche Explorer werden abgefragt …");
  results.hidden = true;
  let tokenError = "";
  try {
    if (network === "bitcoin") {
      const [stats, txs] = await Promise.all([
        getJSON(API.bitcoin + "/address/" + encodeURIComponent(address)),
        getJSON(API.bitcoin + "/address/" + encodeURIComponent(address) + "/txs")
      ]);
      renderBitcoin(address, stats, txs);
      const sats = sumStats(stats, "funded_txo_sum") - sumStats(stats, "spent_txo_sum");
      updateCard({ network, address }, {
        balance: formatUnits(sats, 8) + " BTC",
        count: sumStats(stats, "tx_count")
      });
    } else {
      const [details, txs, tokenResult] = await Promise.all([
        getJSON(API.ethereum + "/addresses/" + encodeURIComponent(address)),
        getJSON(API.ethereum + "/addresses/" + encodeURIComponent(address) + "/transactions"),
        getEthereumTokens(address)
      ]);
      tokenError = tokenResult.error;
      renderEthereum(address, details, txs, tokenResult.tokens, tokenError);
      const usdt = findEthereumUsdt(tokenResult.tokens);
      updateCard({ network, address }, {
        balance: formatUnits(details.coin_balance || "0", 18, 6) + " ETH",
        count: details.transaction_count ?? 0,
        usdt: formatUnits(usdt?.value || "0", 6, 6),
        tokenError
      });
    }

    results.hidden = false;
    results.scrollIntoView({ behavior: "smooth", block: "start" });
    showStatus(tokenError
      ? "ETH und Aktivität geladen; die USDT-Abfrage ist derzeit fehlgeschlagen."
      : "Daten erfolgreich geladen.", tokenError ? "" : "success");
    window.setTimeout(() => { statusBox.hidden = true; }, 3200);
  } catch (error) {
    showStatus(error.message || "Die Anfrage ist fehlgeschlagen. Bitte prüfe die Adresse und versuche es erneut.", "error");
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>Hinzufügen &amp; prüfen</span><span aria-hidden=\"true\">↗</span>";
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const network = networkInput.value;
  const address = addressInput.value.trim();
  if (await addToWatchlist(network, address)) await lookup(network, address);
});

refreshButton.addEventListener("click", refreshWatchlist);
listRoot.addEventListener("click", async event => {
  const remove = event.target.closest("[data-remove]");
  if (remove) {
    const item = watchlist.find(entry => itemId(entry.network, entry.address) === remove.dataset.remove);
    if (!item) return;
    watchlist = watchlist.filter(entry => entry !== item);
    await saveWatchlist();
    renderWatchlist();
    return;
  }
  const details = event.target.closest("[data-details]");
  if (details) {
    const item = watchlist.find(entry => itemId(entry.network, entry.address) === details.dataset.details);
    if (item) await lookup(item.network, item.address);
  }
});

$("#example-button").addEventListener("click", () => {
  networkInput.value = "bitcoin";
  addressInput.value = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
  networkInput.dispatchEvent(new Event("change"));
  showStatus("Öffentliche Bitcoin-Beispieladresse eingefügt. Mit „Hinzufügen & prüfen“ werden Live-Daten geladen.", "success");
});

$("#copy-address").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("#result-address").textContent);
    showStatus("Adresse kopiert.", "success");
  } catch {
    showStatus("Kopieren ist in diesem Browser nicht verfügbar.", "error");
  }
});

networkInput.addEventListener("change", () => {
  addressInput.placeholder = networkInput.value === "bitcoin"
    ? "Bitcoin-Adresse (bc1…, 1… oder 3…)"
    : "Ethereum-Adresse (0x + 40 Hex-Zeichen)";
});

initTelegram();
loadWatchlist().then(() => refreshWatchlist(false));

