RFID Attendance Prototype (Frontend-only)
========================================

This package is a static, frontend-only prototype for your thesis. It simulates an RFID USB keyboard-emulating reader by accepting pasted or typed UIDs into the focused scan field. All data is stored in the browser using localStorage so there is no backend/API required.

Contents:
- index.html  -- single-page app with Registrar, Professor, Student, Admin, Seat Reservation views
- styles.css  -- UI styles
- app.js      -- client-side logic, data model, localStorage handling
- README.md   -- this file

How to use locally (no server required):
1. Unzip the package and open index.html in your browser (double-click).
2. Use the 'Seed Demo Data' button to reset and seed sample users, rooms, students, and subjects.
3. To simulate RFID taps: click the 'Professor' view, focus the RFID input, and type or paste the UID (e.g. CARD1001) or use your USB keyboard-emulating reader. Then click 'Tap In' or 'Tap Out'.
4. Reservations: go to Seat Reservation, choose room, click an available seat, then Reserve (provide your student numeric id to reserve).

Notes:
- Time is fetched from worldtimeapi.org (Asia/Manila) for timestamps when available; if offline, local system time is used.
- Data is stored in your browser's localStorage under key: rfid_prototype_data_v1. You can export as JSON via the UI.
- This prototype is intended for demonstration and thesis UI/UX design; for production, implement a backend, secure authentication, and persistent database.

To upload to GitHub (web GUI) for viewing only:
1. Create a new repo on GitHub (do not make it private if you want GitHub Pages hosting).
2. Upload the contents of the folder (index.html, styles.css, app.js, README.md) into the repo root or into a /docs folder for GitHub Pages.
3. If using /docs, enable Pages from branch main /docs in the repo Settings -> Pages.
