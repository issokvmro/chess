// Saves options to chrome.storage
const saveOptions = () => {
    const serverUrl = document.getElementById('serverUrl').value;

    chrome.storage.sync.set(
        { serverUrl: serverUrl },
        () => {
            // Update status to let user know options were saved.
            const status = document.getElementById('status');
            status.style.display = 'block';
            setTimeout(() => {
                status.style.display = 'none';
            }, 750);

            // Notify background script to update immediately
            chrome.runtime.sendMessage({ type: "CONFIG_UPDATED" });
        }
    );
};

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
const restoreOptions = () => {
    chrome.storage.sync.get(
        { serverUrl: 'http://127.0.0.1:5000/solve' },
        (items) => {
            document.getElementById('serverUrl').value = items.serverUrl;
        }
    );
};

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('save').addEventListener('click', saveOptions);
