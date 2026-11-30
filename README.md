# My Web3 Wallet — WalletConnect QR

Static GitHub Pages site for a user-initiated WalletConnect connection.

## Use
1. Create a WalletConnect project at https://dashboard.walletconnect.com and copy its Project ID.
2. Open the published site and paste the Project ID into the field.
3. Click QR-code creation and scan in Trust Wallet.
4. Approve the connection inside the wallet.

The page requests only read-only Ethereum account/chain methods. It does not request signatures, transactions, private keys, or recovery phrases.

## GitHub Pages
The repository includes a GitHub Actions deployment workflow. In repository Settings → Pages, select **GitHub Actions** as the source if Pages is not enabled. Then pushes to main deploy the static site.
