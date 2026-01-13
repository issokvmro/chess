// Background Service Worker
let SERVER_URL = "http://127.0.0.1:5000/solve";

function loadConfig() {
    chrome.storage.sync.get({ serverUrl: 'http://127.0.0.1:5000/solve' }, (items) => {
        SERVER_URL = items.serverUrl;
        console.log("Server URL set to:", SERVER_URL);
    });
}

// Load on start
loadConfig();

// Listen for config updates
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "CONFIG_UPDATED") {
        loadConfig();
    }

    if (request.type === "SOLVE") {
        const targetUrl = SERVER_URL || "http://127.0.0.1:5000/solve";
        console.log("Solving via:", targetUrl);

        fetch(targetUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fen: request.fen })
        })
            .then(response => response.json())
            .then(data => sendResponse({ success: true, data: data }))
            .catch(error => sendResponse({ success: false, error: error.toString() }));

        return true; // Will respond asynchronously
    }
});
