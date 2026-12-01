# StockSmart: Bar Inventory Management App

**Module:** B8IS138 Mobile and Social Computing
**Assessment:** CA2 Mobile Application Group Project (50%)
**Lecturer:** Dr Basel Magableh
**Institution:** Dublin Business School, School of Computing
**Group members:** Swasthika Nagaraja (20029169) and Giulia [surname] ([student number])
**Group number:** [Group XX]

> Items in [square brackets] are placeholders. Replace them with your real details, then delete this note.

---

## 1. About the App

StockSmart is a cross-platform mobile app that helps bar staff and managers carry out stocktakes quickly and keep track of stock levels. Staff start a stocktake, record the quantity of each product on hand location by location, and review the results on a dashboard.

### Main features

- **Home screen:** start a new stocktake, see total products and locations, and resume a draft stocktake with its progress (for example "2 of 3 locations counted").
- **Stock screen:** view and manage products and their quantities. [confirm: add, edit, delete]
- **Catalogue screen:** browse and search products loaded from an external data source. [confirm: search / filter / details]
- **Dashboard screen:** summary of stock levels, including low-stock items. [confirm]
- **Validated input form:** required fields and valid, non-negative quantities, with clear error messages.
- **Local storage:** stock data and stocktakes are saved on the device and reloaded when the app reopens.
- **Bottom tab navigation** between Stock, Catalogue and Dashboard.

---

## 2. Technology

| Item | Choice |
|---|---|
| Framework | Expo / React Native (created with `create-expo-app`) |
| Language | TypeScript [confirm] |
| Navigation | Expo Router (file-based routing) with bottom tab navigation |
| Local storage | [AsyncStorage] |
| External data | [API name and URL] |
| Version control | Git and GitHub |

---

## 3. Prerequisites

Install the following before running the app:

1. **Node.js** (LTS version) and **npm**. Download from https://nodejs.org
2. **Git**. Download from https://git-scm.com
3. **Expo Go** app on your phone (Android or iOS), *or* an Android emulator / iOS simulator.

Check your installation:

```bash
node -v
npm -v
git --version
```

---

## 4. How to Run the App

### Step 1: Get the code

Clone the repository (or unzip the submitted project folder):

```bash
git clone [repository URL]
cd [project folder name]
```

### Step 2: Install dependencies

The `node_modules` folder is not included in the submission, so it must be recreated from `package.json`:

```bash
npm install
```

### Step 3: Start the development server

```bash
npx expo start
```

A QR code and a list of options (Expo Go, Android emulator, iOS simulator) will appear in the terminal. The app's screens are in the `src/app` folder.

### Step 4: Open the app

**On a physical phone (recommended):**

1. Make sure your phone and computer are on the **same Wi-Fi network**.
2. Install and open **Expo Go**.
3. Android: choose *Scan QR code* inside Expo Go and scan the QR code from the terminal.
   iOS: scan the QR code with the Camera app.

**On an emulator / simulator:**

- Android emulator (Android Studio must be installed and an emulator running): press `a` in the terminal.
- iOS simulator (macOS with Xcode only): press `i` in the terminal.

---

## 5. Data Source

The Catalogue screen loads data from [API / JSON source and URL]. [State whether an API key is needed. If one is, say where to put it, for example in a `.env` file, and give the variable name, but do NOT commit real keys to GitHub.]

If the data cannot be loaded (for example no internet), the app shows an error message and [falls back to the last saved data / lets the user retry].

---

## 6. Local Storage

The app uses [AsyncStorage] to save the following on the device:

- stock items and quantities
- stocktake records, including drafts
- [preferences / favourites]

Data persists after the app is closed and reopened. To reset it, clear the app's data in the phone settings or uninstall and reinstall Expo Go.

---

## 7. Project Structure

```text
[project folder]/
├── src/
│   └── app/              # screens and routes (Expo Router, file-based routing)
├── components/           # reusable UI components [confirm location]
├── assets/               # images and icons
├── package.json          # dependencies and scripts
└── README.md
```

> Update this tree to match your actual folders.

---

## 8. Testing

The app was tested manually on [a physical Android device / emulator]. Main checks:

- app launches and the Home screen loads
- navigation between all tabs works
- form validation rejects empty and invalid input
- data persists after closing and reopening the app
- the catalogue shows an error message when offline instead of crashing

---

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| QR code does not connect | Check phone and computer are on the same Wi-Fi, or run `npx expo start --tunnel` |
| App shows old code or odd errors | Clear the cache: `npx expo start -c` |
| `npm install` fails | Delete `node_modules` and `package-lock.json`, then run `npm install` again |
| Port already in use | Accept the prompt to use another port, or close other Expo sessions |
| Expo Go version mismatch | Update Expo Go from the app store |

---

## 10. Team Contributions

| Member | Main contributions |
|---|---|
| Swasthika Nagaraja | [e.g. Home and Stock screens, local storage, validation] |
| Giulia [surname] | [e.g. Catalogue screen, API integration, Dashboard] |
| Both | Planning, testing, documentation, report and demonstration video |

Commit history in the GitHub repository shows each member's work.

---

## 11. Links

- **GitHub repository:** [insert link]
- **Demonstration video (5–7 minutes):** [insert link]
- **Project report:** see `StockSmart_CA2_Project_Report.pdf` in the submission

---

## 12. Acknowledgements and References

- Expo (n.d.) *Expo documentation*. Available at: https://docs.expo.dev (Accessed: 1 December 2026).
- Meta Platforms (n.d.) *React Native documentation*. Available at: https://reactnative.dev (Accessed: 1 December 2026).
- Expo (n.d.) *Expo Router introduction*. Available at: https://docs.expo.dev/router/introduction (Accessed: 1 December 2026).
- [AsyncStorage documentation, if used]
- [External API documentation]

This project was completed for academic purposes as part of the B8IS138 Mobile and Social Computing module at Dublin Business School.
