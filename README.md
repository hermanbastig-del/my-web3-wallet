# My Web3 Wallet — WalletConnect QR

Static GitHub Pages site for a user-initiated WalletConnect connection.

## Use

1. Open the published site: https://hermanbastig-del.github.io/my-web3-wallet/
2. Click **QR-Code erstellen**.
3. Scan the displayed QR code in a compatible WalletConnect wallet (for example, Trust Wallet).
4. Approve the connection inside the wallet.

The WalletConnect Project ID is configured in `src.js`. For production, the corresponding WalletConnect Cloud project should allow this origin:

`https://hermanbastig-del.github.io`

On desktop, the app detects the injected Trust Wallet EIP-1193 provider (`isTrust` / `isTrustWallet`) and requests only `eth_requestAccounts` plus the read-only `eth_chainId` lookup. The wallet extension displays the permission prompt. If no Trust Wallet provider is present, the app falls back to WalletConnect with an optional EVM namespace and only the read-only `eth_accounts` method. It never requests signatures or transactions, and it never asks for private keys or recovery phrases.

The page also offers the official Trust Wallet universal link (`https://link.trustwallet.com/wc?uri=...`) as an alternative to scanning the QR code.

## GitHub Pages

The repository includes a GitHub Actions deployment workflow. In repository **Settings → Pages**, select **GitHub Actions** as the source. Pushes to `main` then deploy the static site automatically.
