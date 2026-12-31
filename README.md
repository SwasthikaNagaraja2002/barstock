# StockSmart: Bar Inventory Management App

B8IS138 Mobile and Social Computing, CA2 Group Project. Lecturer: Dr Basel Magableh.
Group: Giulia Gomes S Barros (20033572) and Swasthika Nagaraja (20029169).

## Features
- **Home:** start a stocktake, record a delivery, view totals and recent stocktakes
- **Stock Count:** count by location (Upstairs Bar, Downstairs Bar, Spirit Room) in cases and loose bottles
- **Products:** add, edit, delete, search, filter by category, or import from online search
- **Deliveries:** record, edit and delete supplier deliveries
- **Dashboard:** stock usage by reporting period, consumption chart and stocktake history

## Technology
Expo / React Native, TypeScript, bottom tab navigation, AsyncStorage, Open Food Facts, Git and GitHub.

## Prerequisites
Node.js (LTS), npm, Git, and Expo Go on an Android or iOS phone (or an emulator/simulator).

## Run the app
```bash
git clone https://github.com/SwasthikaNagaraja2002/barstock.git
cd barstock
npm install
npx expo start
```
Connect the phone and computer to the same Wi-Fi. On Android, scan the QR code in Expo Go; on iOS, scan it with the Camera app. For an emulator press `a`, or `i` for the iOS simulator (macOS only).

## Data source
Online product search uses [Open Food Facts](https://world.openfoodfacts.org). Searching needs an internet connection. No personal API key is needed. The app calls the Open Food Facts test server (`world.openfoodfacts.net`).

## Local storage
Products, stocktakes and deliveries are saved on the device and remain after the app is reopened.

## How to use
1. Add products manually or with **Search online**.
2. Tap **Start New Stocktake** and enter counts for each location.
3. Tap **Complete Stocktake** (unlocks when all counts are entered).
4. Record deliveries as stock arrives.
5. After a second stocktake, open **Dashboard** to see usage (opening + deliveries - closing).

## Troubleshooting
| Problem | Fix |
|---|---|
| QR code does not connect | Use the same Wi-Fi, or `npx expo start --tunnel` |
| Old code or odd errors | `npx expo start -c` |
| `npm install` fails | Delete `node_modules` and run `npm install` again |

## Team contributions
| Member | Contributions |
|---|---|
| Swasthika Nagaraja | Project setup, navigation, types, storage foundation, documentation |
| Giulia Gomes S Barros | Home UI, catalogue and API, stock count, deliveries, dashboard |
| Both | Planning, testing, video and report; equal contribution overall |

## Links
- GitHub repository: https://github.com/SwasthikaNagaraja2002/barstock
- Demonstration video: [link]
- Report: `StockSmart_CA2_Project_Report.pdf`

## References
- https://docs.expo.dev
- https://reactnative.dev
- https://openfoodfacts.github.io/openfoodfacts-server/api/
