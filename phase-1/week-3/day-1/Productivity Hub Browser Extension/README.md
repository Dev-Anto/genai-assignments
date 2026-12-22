# Productivity Hub

Productivity Hub is a Manifest V3 Chromium extension for Google Chrome and Microsoft Edge. It opens in the browser Side Panel and uses HTML, CSS, and modular Vanilla JavaScript.

## Install

1. In Chrome, open `chrome://extensions`; in Edge, open `edge://extensions`.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select this project folder.
4. Pin Productivity Hub and click its toolbar icon to open the Side Panel.
5. After changing extension files, reload Productivity Hub from the extensions page.

## Tools

- **Quick Notes:** Create, search, edit, and delete notes. Note changes are saved locally.
- **Screenshot:** Open the Side Panel from the toolbar icon while the target page is active. Choose Rectangle, Freehand Shape, Circle, or Visible Page. Review the PNG preview and explicitly choose **Download PNG**; **Recapture** returns to the same mode. Browser-internal pages and local files are not capturable.
- **World Clock:** Search by city, country, or IANA time-zone ID. Add any available city once, drag cards to reorder, and remove them as needed. Settings provide 12-hour (AM/PM) or 24-hour time and digital-list or analog clock designs. The local weekday and date use `dd/mm/yyyy`.
- **Translator:** Choose a source language or automatic detection, select a target language, then click **Translate**. The MyMemory free service accepts up to 500 UTF-8 bytes per request and may limit unauthenticated use to 5,000 characters per day. Copy or clear the result. Translation text is not stored locally.
- **Unit Converter:** Convert length, mass, time, volume, area, temperature, speed, pressure, energy, power, digital storage, angle, frequency, and force. Results include conversion details, a complete equivalent-units table, and copy controls. Input accepts decimal and scientific notation.
- **Dashboard:** Open each tool from a shortcut card, review the latest saved notes, and see the actual configured world clocks.
- **Settings:** Persist theme, World Clock time format and design, converter precision, and Translator default languages.

## Permissions and services

- `storage`: Save notes, theme, clock selections, and preferences locally.
- `activeTab`, `scripting`, `downloads`: Capture and download screenshots from the tab explicitly authorized by opening the Side Panel from the toolbar action.
- `sidePanel`: Open Productivity Hub in the browser Side Panel.
- `clipboardWrite`: Copy translations and conversion results.
- Host access is limited to `https://api.mymemory.translated.net/*`, used only for explicitly submitted translation requests. MyMemory's terms state submitted text segments may be retained long-term; do not submit sensitive text. Requests are subject to free-tier quotas and service availability.

Screenshots are held in memory only for preview and are downloaded as PNG files; they are not saved to extension storage. Unit conversion runs locally. No backend, account, or user data synchronization is used.
