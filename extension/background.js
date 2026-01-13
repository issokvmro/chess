// Background Service Worker
const SERVER_URL = "http://127.0.0.1:5000/solve";

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "SOLVE") {
        fetch(SERVER_URL, {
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
