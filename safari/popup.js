// Safari Web Extensions share the same API as Chrome for the most part
document.addEventListener('DOMContentLoaded', () => {
    const voiceSelect = document.getElementById('voice-select');
    const volumeSlider = document.getElementById('volume-slider');
    const volumeValue = document.getElementById('volume-value');
    const readBtn = document.getElementById('read-btn');
    const stopBtn = document.getElementById('stop-btn');

    // Load saved settings
    // Safari supports browser.storage.sync
    browser.storage.sync.get(['volume', 'voiceUri'], (items) => {
        if (items.volume) {
            volumeSlider.value = items.volume;
            volumeValue.textContent = items.volume;
        }
    });

    // Populate voices
    function populateVoices() {
        const voices = window.speechSynthesis.getVoices();
        voiceSelect.innerHTML = '';

        if (voices.length === 0) {
            const option = document.createElement('option');
            option.text = "No voices available (or loading...)";
            voiceSelect.add(option);
            return;
        }

        browser.storage.sync.get(['voiceUri'], (items) => {
            const savedVoiceUri = items.voiceUri;

            voices.forEach((voice) => {
                const option = document.createElement('option');
                option.textContent = `${voice.name} (${voice.lang})`;
                option.value = voice.voiceURI;

                if (voice.default) {
                    option.textContent += ' -- DEFAULT';
                }

                if (savedVoiceUri === voice.voiceURI) {
                    option.selected = true;
                }

                voiceSelect.appendChild(option);
            });
        });
    }

    populateVoices();
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = populateVoices;
    }

    // Event Listeners
    volumeSlider.addEventListener('input', () => {
        volumeValue.textContent = volumeSlider.value;
        browser.storage.sync.set({ volume: volumeSlider.value });
    });

    voiceSelect.addEventListener('change', () => {
        browser.storage.sync.set({ voiceUri: voiceSelect.value });
    });

    readBtn.addEventListener('click', () => {
        const volume = parseFloat(volumeSlider.value);
        const voiceUri = voiceSelect.value;

        browser.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs[0] || !tabs[0].id) return;

            browser.scripting.executeScript({
                target: { tabId: tabs[0].id },
                function: startReading,
                args: [volume, voiceUri]
            }).catch(err => console.error("Script injection failed", err));
        });
    });

    stopBtn.addEventListener('click', () => {
        browser.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs[0] || !tabs[0].id) return;

            browser.scripting.executeScript({
                target: { tabId: tabs[0].id },
                function: stopReading
            }).catch(err => console.error("Script injection failed", err));
        });
    });
});

function startReading(volume, voiceUri) {
    try {
        window.speechSynthesis.cancel();

        function findMainContent() {
            // 1. Look for common article/main tags
            const selectors = ['article', 'main', '[role="main"]', '.post-content', '.article-body', '#content'];
            for (const selector of selectors) {
                const el = document.querySelector(selector);
                if (el && el.innerText.trim().length > 200) { // arbitrary threshold for "real" content
                    return el.innerText;
                }
            }

            // 2. Heuristic: Find the largest block of text
            const paragraphs = Array.from(document.querySelectorAll('p'));
            if (paragraphs.length > 5) {
                // If we have many paragraphs, try to find the container with the most p tags
                const parentCounts = new Map();
                let maxCount = 0;
                let bestParent = document.body;

                paragraphs.forEach(p => {
                    if (p.innerText.trim().length < 20) return; // ignore short captions
                    const parent = p.parentElement;
                    const count = (parentCounts.get(parent) || 0) + 1;
                    parentCounts.set(parent, count);
                    if (count > maxCount) {
                        maxCount = count;
                        bestParent = parent;
                    }
                });

                if (maxCount > 3) {
                    return bestParent.innerText;
                }
            }

            // 3. Last resort: Body
            return document.body.innerText;
        }

        const text = findMainContent();

        if (!text || text.trim().length === 0) {
            alert('No significant text found on this page to read.');
            return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.volume = volume;

        if (voiceUri) {
            const voices = window.speechSynthesis.getVoices();
            const selectedVoice = voices.find(v => v.voiceURI === voiceUri);
            if (selectedVoice) {
                utterance.voice = selectedVoice;
            }
        }

        utterance.onerror = (event) => {
            console.error('SpeechSynthesisUtterance error', event);
        };

        window.speechSynthesis.speak(utterance);
    } catch (e) {
        console.error("Error starting speech synthesis:", e);
        alert("An error occurred while trying to read the page.");
    }
}

function stopReading() {
    try {
        window.speechSynthesis.cancel();
    } catch (e) {
        console.error("Error stopping speech synthesis:", e);
    }
}
