# Nova Wallet (iOS prototype v0.2)

The Windows/Expo project bundle is committed at [nova-wallet/Nova_Wallet_EinKlick_Windows.zip](nova-wallet/Nova_Wallet_EinKlick_Windows.zip).

## Start on Windows
1. Download the ZIP archive from the link above and extract it.
2. Open the extracted `Nova_Wallet` directory.
3. Run `NOVA_WALLET_STARTEN.bat`.
4. When the Expo QR code appears, scan it with Expo Go on an iPhone. Both devices must be on the same Wi-Fi network.

Install Node.js LTS first: https://nodejs.org/

## Build a standalone iOS app
Run `build_ios_preview.bat` after configuring an Expo/EAS account. Apple signing and an eligible Apple developer setup may be required.

## Prototype scope
Wallet creation/import, local secure-store integration, native balances on Ethereum/BNB Smart Chain/Polygon, CoinGecko price display, native transfers, receive QR code and basic portfolio tabs.

## Important limitations
This is an unaudited prototype, not production-ready wallet software. Do not store meaningful funds or enter the recovery phrase of a valuable wallet. ERC-20/BEP-20 balances, swaps, dApp connectivity, hardware wallets, fiat on-ramp, and durable transaction history are not implemented.
