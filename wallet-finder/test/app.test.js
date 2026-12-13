import assert from "node:assert/strict";
import { test } from "node:test";

const ETHEREUM_USDT = "0xdac17f958d2ee523a2206206994597c13d831ec7";

test("renders BTC, ETH and verified Ethereum USDT from simulated explorer data", async t => {
  const elements = new Map();
  const listeners = new Map();
  const storage = new Map();
  const requests = [];
  let tokenApiUnavailable = false;

  function makeElement(selector) {
    const element = {
      selector,
      hidden: false,
      disabled: false,
      className: "",
      textContent: "",
      value: "",
      href: "",
      dataset: {},
      classList: { add() {} },
      style: { setProperty() {} },
      addEventListener(eventName, listener) {
        listeners.set(selector + ":" + eventName, listener);
      },
      focus() {},
      scrollIntoView() {},
      closest() { return null; }
    };
    let markup = "";
    Object.defineProperty(element, "innerHTML", {
      get() { return markup; },
      set(value) {
        markup = String(value);
        for (const match of markup.matchAll(/\bid="([^"]+)"/g)) {
          if (!elements.has("#" + match[1])) elements.set("#" + match[1], makeElement("#" + match[1]));
        }
      }
    });
    return element;
  }

  const original = {
    document: globalThis.document,
    window: globalThis.window,
    localStorage: Object.getOwnPropertyDescriptor(globalThis, "localStorage"),
    fetch: globalThis.fetch
  };
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (key === "localStorage") {
        if (value) Object.defineProperty(globalThis, key, value);
        else delete globalThis[key];
        continue;
      }
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });

  elements.set("#document-body", makeElement("#document-body"));
  elements.set("#document-root", makeElement("#document-root"));
  globalThis.document = {
    body: elements.get("#document-body"),
    documentElement: elements.get("#document-root"),
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, makeElement(selector));
      return elements.get(selector);
    }
  };
  globalThis.window = {
    Telegram: null,
    setTimeout(callback) { callback(); return 0; }
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, String(value)); }
  } });
  globalThis.fetch = async url => {
    requests.push(String(url));
    if (String(url).includes("mempool.space/api/address/")) {
      const body = String(url).endsWith("/txs") ? [] : {
        chain_stats: { funded_txo_sum: 250000000, spent_txo_sum: 100000000, tx_count: 10 },
        mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0, tx_count: 0 }
      };
      return { ok: true, status: 200, json: async () => body };
    }
    if (String(url).endsWith("/token-balances")) {
      if (tokenApiUnavailable) return { ok: false, status: 503, json: async () => ({}) };
      return {
        ok: true,
        status: 200,
        json: async () => [
          {
            value: "12345678",
            token: { address_hash: ETHEREUM_USDT, name: "Unexpected label", symbol: "FAKE", decimals: "6" }
          },
          {
            value: "999000000",
            token: { address_hash: "0x1111111111111111111111111111111111111111", name: "Impostor token", symbol: "USDT", decimals: "6" }
          }
        ]
      };
    }
    if (String(url).endsWith("/transactions")) {
      return { ok: true, status: 200, json: async () => ({ items: [] }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ coin_balance: "1000000000000000000", transaction_count: 4 })
    };
  };

  await import("../app.js?simulated-test");
  await new Promise(resolve => setImmediate(resolve));
  const submit = listeners.get("#lookup-form:submit");
  assert.equal(typeof submit, "function");

  elements.get("#network").value = "bitcoin";
  elements.get("#address").value = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
  await submit({ preventDefault() {} });
  assert.equal(elements.get("#native-balance").textContent, "1,5 BTC");
  assert.equal(elements.get("#asset-label").textContent, "BTC UNBESTÄTIGT");
  assert.equal(elements.get("#results").hidden, false);

  elements.get("#network").value = "ethereum";
  elements.get("#address").value = "0x2222222222222222222222222222222222222222";
  await submit({ preventDefault() {} });
  assert.equal(elements.get("#native-balance").textContent, "1 ETH");
  assert.equal(elements.get("#asset-label").textContent, "USDT-GUTHABEN");
  assert.equal(elements.get("#secondary-value").textContent, "12,345678 USDT");
  assert.match(elements.get("#tokens-list").innerHTML, /Tether USD/);
  assert.equal(elements.get("#usdt-amount-ethereum-0x2222222222222222222222222222222222222222").textContent, "12,345678 USDT");

  tokenApiUnavailable = true;
  elements.get("#address").value = "0x3333333333333333333333333333333333333333";
  await submit({ preventDefault() {} });
  assert.equal(elements.get("#secondary-value").textContent, "Nicht verfügbar");
  assert.match(elements.get("#tokens-list").innerHTML, /konnten nicht geladen werden/);
  assert.ok(requests.some(url => url.includes("mempool.space")));
  assert.ok(requests.some(url => url.includes("eth.blockscout.com") && url.endsWith("/token-balances")));
});

