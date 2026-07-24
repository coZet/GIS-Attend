# QR Code Attendance System (Vanilla JS)

> Original project by [Mooyi07](https://github.com/Mooyi07/GIS-Attend) — this repo is a modified fork with additional features.

A browser-based QR Code Attendance System built using **vanilla JavaScript**, HTML, and CSS — no Node.js or backend setup required.  
Supports camera-based scanning and image uploads, records attendance with timestamps, and exports the data to Excel.

## 🙏 Credits
- Original repository: [Mooyi07/GIS-Attend](https://github.com/Mooyi07/GIS-Attend)

## 📌 Features
- **QR Code Generation** — Generate QR codes for student name + LRN.
- **QR Code Scanning** — Supports live camera feed or uploaded images.
- **IN / OUT Attendance** — Toggle between IN and OUT mode; each scan logs the current mode.
- **Cooldown Protection** — Same QR cannot re-scan within 3 minutes to prevent duplicates.
- **Timetable View** — Weekly teacher timetable rendered directly in the Scan tab.
- **Multi-Camera Support** — Select from available devices.
- **Attendance Logging** — Records each scan with:
  - Timestamp
  - LRN (Learning Reference Number)
  - Student Name
  - Type (IN / OUT)
- **Excel Export** — Download attendance records as `.xlsx`.
- **Live Last Scan** — Instant feedback chip showing the most recent scan.

## 🛠 Tech Stack
- HTML5
- CSS3
- JavaScript (Vanilla)
- [jsQR](https://github.com/cozmo/jsQR) — QR code decoding
- [QRCode.js](https://github.com/davidshimjs/qrcodejs) — QR code generation
- [SheetJS](https://sheetjs.com/) — Excel file generation

## 📂 Project Structure
```
📦 qr-attendance
├── index.html           # Main HTML (tabbed UI: Scan / Attendance / Generate)
├── styles.css           # Styling
├── js
│   ├── script.js        # Main JS logic (scanner, attendance, cooldown)
│   ├── timetable.js     # Timetable data
│   ├── qrcode.js        # QR code generation library
│   ├── jsQR.js          # QR decoding library
│   └── xlsx.full.min.js # SheetJS library for Excel export
├── read-timetable.js    # Utility to regenerate timetable.js from Tr-timetable.xlsx
├── Tr-timetable.xlsx    # Source timetable
├── test
│   └── timetable.test.js # Node tests (node --test)
├── package.json
└── README.md
```

## 🚀 How to Run
1. **Clone or download** this repository.
2. Open `index.html` in a browser.  
   > ⚠️ For camera access, use `https` or `http://localhost` (some browsers block cameras on `file://`).
3. Use the **Scan** tab to scan QR codes (camera or image upload). Use the IN / OUT toggle before scanning.
4. Switch to **Attendance** to review logs and export to Excel.
5. Use **Generate** to create new student QR codes.

## 🔄 Updating Timetable from Excel
1. Edit `Tr-timetable.xlsx` and save/close it.
2. Run:
   ```bash
   node read-timetable.js
   ```
3. Refresh the browser.

## 📸 Screenshots
*(Add screenshots of your UI here)*

## 📜 License
Original project by Mooyi07. This fork is for demonstration and educational purposes. Modify freely for personal or educational use.
