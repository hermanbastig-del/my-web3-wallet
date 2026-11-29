# NOVA WALLET — v0.4.0 Teststand

NOVA WALLET is a non-custodial iOS wallet prototype built with React Native, Expo SDK 58 and ethers v6.

## Gewünschter Wallet-Start
- No account, email registration or KYC workflow in the app.
- A fresh installation creates a unique 12-word BIP-39 recovery phrase locally using secure device randomness.
- The phrase is shown for offline backup; one randomly selected word must be confirmed before storing and activating the wallet.
- Normal app restarts reuse the saved wallet. They do not generate a replacement.
- A fresh install is detected via app-local data. iOS Keychain data may survive uninstall; the previous key is replaced only after the newly generated phrase has been backed up and confirmed. Back up the old wallet before uninstalling.

## Current test package
The latest v0.4.0 test project ZIP is attached in the ChatGPT conversation as **Nova_Wallet_v0.4.0_Test.zip**. The ZIP includes the React Native app source, Expo/EAS configuration, Windows launcher scripts, German instructions, security/privacy notes and source-level tests.

**Important repository note:** `nova-wallet/Nova_Wallet_EinKlick_Windows.zip` is the earlier v0.2 starter archive. It is not the latest v0.4.0 package.

## Start the v0.4.0 test package
1. Download the v0.4.0 ZIP from the current ChatGPT conversation and extract it.
2. Install Node.js 22.13 or newer from https://nodejs.org/.
3. Run `Nova_Wallet/NOVA_WALLET_STARTEN.bat` on Windows.
4. Scan the Expo QR code with Expo Go on an iPhone (both devices on the same Wi-Fi).

To create a standalone iOS preview, run `build_ios_preview.bat` and sign in to Expo/EAS. Apple signing may be required.

## Verification and limits
The JS/JSX parse check and five onboarding-contract tests passed locally. The complete dependency install timed out in the authoring environment, so Expo Doctor, the full ethers-based test suite, a native iOS cloud build and a physical-device test have not been completed.

This remains an unaudited test prototype. Use only valueless test wallets and test networks. No independent key-management audit or penetration test has been completed. No swaps, bridges, dApp browser/WalletConnect, hardware-wallet support, fiat on-ramp, NFT gallery, full on-chain history indexing or phishing detection.

See the v0.4.0 ZIP's `README.md`, `SECURITY.md` and `PRIVACY.md` for detailed instructions and limitations.
