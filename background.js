// background.js
// Captures the Discord Auth Token from outgoing requests to the API.

let authToken = null;

// Listen for requests to the Discord API to snag the token
chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    // We only care if we haven't found a token yet, or to refresh it.
    // We look for the 'authorization' header.
    for (const header of details.requestHeaders) {
      if (header.name.toLowerCase() === 'authorization') {
        if (authToken !== header.value) {
          authToken = header.value;
          console.log('[BullyTimer-BG] Token captured/updated.');
          // Save it to storage so content script can access it
          chrome.storage.local.set({ discordToken: authToken });
        }
        break;
      }
    }
  },
  { urls: ["https://discord.com/api/*"] },
  ["requestHeaders"] // We need to see the headers
);
