# Bully Timer Extension

A Chrome extension that tracks the time since the last `!bully` (e.g., `!fully`, `!sully`) command in the Hyperfixed Discord server.

## Installation

1.  Open Chrome and navigate to `chrome://extensions`.
2.  Enable **Developer mode** in the top right corner.
3.  Click **Load unpacked**.
4.  Select the folder containing this `manifest.json` file (the `bully-ext` directory).

## Features

-   **Automatic Detection:** Watches chat messages for commands matching the pattern `!*ully` (where `*` is any single letter).
-   **Server Specific:** The timer only appears and tracks messages when you are in the Hyperfixed server (ID: `1263604289436385493`).
-   **Persistence:** The timer remembers the last bully time even if you close the browser.
-   **Visual Timer:** Shows a floating timer in the top-right corner of the Discord window.

## Usage

-   Go to the Hyperfixed Discord server.
-   You should see a timer in the top right.
-   When someone types `!fully` (or similar), the timer resets to 0s.
