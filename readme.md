AquaAlert — Smart Water Leakage Detector
Live website: https://261ai129.github.io/aqua-alert/

A responsive, browser-based frontend demo for a smart water leak monitoring system. AquaAlert presents simulated sensor readings and clearly identifies that no ESP32 hardware is connected.

Pages
Overview (
index.html
) — system status, simulated sensor value, demo water-usage chart, and navigation.
Water leakage (
leakage.html
) — SAFE / LEAKAGE DETECTED state and the interactive test control.
Alert history (
alert-history.html
) — simulated events saved in the browser, with CSV download and clear-history controls.
Features
Blue-and-white responsive interface for desktop and mobile.
TEST LEAKAGE simulates a leak, updates the status, and records the event date/time.
Alert history uses browser localStorage, so it stays in the same browser on the same device.
Demo daily, weekly, and monthly water-usage chart.
CSV export and clear-history actions.
ESP32 connection is shown as disconnected; simulated values are labelled as such.
Run locally
Open 
index.html
 in a browser, or serve the project folder with a local static server:

Bash

python3 -m http.server 8000
Then visit http://localhost:8000.

Project files
text

index.html        Overview page
leakage.html      Water leakage page
alert-history.html Alert history page
style.css         Shared styles
script.js         Shared browser interactions
Important limitation
This GitHub Pages site is a frontend demo only. It does not connect to an ESP32, read a physical water sensor, send notifications, or measure actual water consumption. All sensor values, alerts, and usage chart data are simulated. Real hardware functionality requires a secure backend and a tested ESP32 integration.
