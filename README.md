# My Web3 Wallet — WalletConnect QR

Static GitHub Pages site for a user-initiated WalletConnect connection.

## Use

1. Open the published site: https://hermanbastig-del.github.io/my-web3-wallet/
2. Click **QR-Code erstellen**.
3. Scan the displayed QR code in a compatible WalletConnect wallet (for example, Trust Wallet).
4. Approve the connection inside the wallet.

The WalletConnect Project ID is configured in `src.js`. For production, the corresponding WalletConnect Cloud project should allow this origin:

`https://hermanbastig-del.github.io`

The app follows Trust Wallet's documented WalletConnect Sign API pattern with optional EVM namespaces. It requests only the read-only methods `eth_accounts` and `eth_chainId`, plus `chainChanged` and `accountsChanged` events. It does not request signatures or transactions, and it never asks for private keys or recovery phrases.

The page also offers the official Trust Wallet universal link (`https://link.trustwallet.com/wc?uri=...`) as an alternative to scanning the QR code.

## GitHub Pages

The repository includes a GitHub Actions deployment workflow. In repository **Settings → Pages**, select **GitHub Actions** as the source. Pushes to `main` then deploy the static site automatically.
