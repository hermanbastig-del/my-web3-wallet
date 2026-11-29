# NOVA WALLET — iOS test build v0.4.0

This branch contains the NOVA WALLET v0.4.0 test package. It is a non-custodial EVM wallet prototype for iOS, built with React Native, Expo SDK 58 and ethers v6.

## No registration / no KYC
- No in-app account, email registration, identity form or KYC workflow.
- A fresh app installation locally generates a new unique 12-word BIP-39 recovery phrase using the platform cryptographic random generator.
- The phrase is shown for offline backup; the user confirms one randomly chosen word before the wallet is saved.
- Normal restarts use the saved wallet. The app does not generate a new wallet every time it opens.
- iOS Keychain items can survive app removal; an app-data marker detects a fresh install, and an old Keychain wallet is replaced only after the new phrase is backed up and confirmed. Back up any previous wallet before uninstalling.

## Included
- Ethereum, BNB Smart Chain and Polygon native balances.
- Native asset price/24-hour change display.
- Manual ERC-20 token import, balance reads and transfers.
- Receive address/QR, send review and local sent-transaction history.
- SecureStore storage, biometric protection where supported, lock/unlock and recovery phrase display.
- Windows Expo launcher and EAS iOS preview build script.
- Privacy/security notes, tests and GitHub Actions validation workflow.

## Download and test
The complete project archive is committed at:
[`releases/Nova_Wallet_v0.4.0_Test.zip`](releases/Nova_Wallet_v0.4.0_Test.zip)

On Windows: install Node.js 22.13 or newer, extract the ZIP and run `Nova_Wallet/NOVA_WALLET_STARTEN.bat`. Scan the QR code with Expo Go on your iPhone (same Wi-Fi).

For a standalone iOS preview, run `build_ios_preview.bat` and sign in to Expo/EAS. Apple signing may be required.

## Test status and limitations
The App.js JSX/JavaScript transpile check passed and five onboarding contract tests passed in the authoring environment. Full npm dependency installation timed out here; a complete Expo dependency install, Expo Doctor, native iOS build and physical-device test have **not** been completed. GitHub Actions is configured to run the full checks after push.

This is an unaudited test prototype, not production-ready wallet software. Use only valueless test wallets; do not deposit funds of value. No independent key-management audit or penetration test has been completed. No swaps, bridges, dApp browser/WalletConnect, hardware-wallet integration, fiat on-ramp, NFT gallery, full on-chain transaction indexing or phishing detection are included.

See [SECURITY.md](nova-wallet-v0.4.0/SECURITY.md), [PRIVACY.md](nova-wallet-v0.4.0/PRIVACY.md) and the README inside the ZIP for more detail.
