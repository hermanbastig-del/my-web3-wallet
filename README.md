# NOVA WALLET — v0.4.0 Teststand

NOVA WALLET is a non-custodial iOS wallet prototype built with React Native, Expo SDK 58 and ethers v6.

## Gewünschter Wallet-Start
- No account, email registration or KYC workflow in the app.
- A fresh installation creates a unique 12-word BIP-39 recovery phrase locally using secure device randomness.
- The phrase is shown for offline backup; one randomly selected word must be confirmed before storing and activating the wallet.
- Normal app restarts reuse the saved wallet. They do not generate a replacement.
- iOS Keychain data may persist across uninstallations. The app detects a fresh install through app-local data and only replaces an old Keychain wallet after the new phrase has been backed up and confirmed. Back up any previous wallet before uninstalling.

## Current repository contents
The complete v0.4.0 test project archive is now stored in this branch at:
`nova-wallet/releases/Nova_Wallet_v0.4.0_Test.zip`

The archive contains the app source, Expo configuration, Windows start/setup scripts, German instructions, privacy/security notes, tests and the GitHub Actions validation workflow. The earlier v0.2 starter archive remains at `nova-wallet/Nova_Wallet_EinKlick_Windows.zip`.

## Start the v0.4.0 test package
1. Download `nova-wallet/releases/Nova_Wallet_v0.4.0_Test.zip` from this branch and extract it.
2. Install Node.js 22.13 or newer from https://nodejs.org/.
3. Run `Nova_Wallet/NOVA_WALLET_STARTEN.bat` on Windows.
4. Scan the Expo QR code with Expo Go on an iPhone (both devices on the same Wi-Fi).

For a standalone iOS preview, run `Nova_Wallet/build_ios_preview.bat` and sign in to Expo/EAS. Apple signing may be required.

## Verification and limits
Five onboarding contract checks passed. The separate mnemonic unit test could not run because npm dependencies were not installed in the authoring environment (the package installation timed out). Expo Doctor, full dependency tests, a native iOS cloud build and a physical-device test have not been completed.

This remains an unaudited test prototype. Use only valueless test wallets and test networks. No independent key-management audit or penetration test has been completed. No swaps, bridges, dApp browser/WalletConnect, hardware-wallet support, fiat on-ramp, NFT gallery, full on-chain history indexing or phishing detection are included.

See the v0.4.0 ZIP's `README.md`, `SECURITY.md` and `PRIVACY.md` for detailed instructions and limitations.
