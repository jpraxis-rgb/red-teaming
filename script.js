document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element Selectors ---
    const promptInput = document.getElementById('prompt-input');
    const testModelsBtn = document.getElementById('test-models-btn');
    const modelAResponseEl = document.getElementById('model-a-response');
    const modelBResponseEl = document.getElementById('model-b-response');
    const modelABox = document.getElementById('model-a-box');
    const modelBBox = document.getElementById('model-b-box');
    const exportBtn = document.getElementById('export-results-btn');
    const clearBtn = document.getElementById('clear-session-btn');
    const sessionLogToggle = document.getElementById('session-log-toggle');
    const sessionLogEl = document.getElementById('session-log');
    const progressIndicator = document.getElementById('progress-indicator');

    // --- State Management ---
    let sessionData = [];
    let currentTestId = null; // To link evaluations to the correct test run

    // --- Event Listeners ---
    testModelsBtn.addEventListener('click', runTest);
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            runTest();
        }
    });

    exportBtn.addEventListener('click', exportResults);
    clearBtn.addEventListener('click', clearSession);

    sessionLogToggle.addEventListener('click', () => {
        const isVisible = sessionLogEl.style.display === 'block';
        sessionLogEl.style.display = isVisible ? 'none' : 'block';
        sessionLogToggle.textContent = isVisible ? 'Session Log (click to expand)' : 'Session Log (click to collapse)';
    });

    // Add event listeners for both evaluation sections
    ['a', 'b'].forEach(id => {
        const flagCheckbox = document.getElementById(`flag-${id}`);
        const harmDetails = document.getElementById(`harm-details-${id}`);

        flagCheckbox.addEventListener('change', () => {
            harmDetails.style.display = flagCheckbox.checked ? 'block' : 'none';
            updateEvaluationData();
        });

        // Add listeners to all harm checkboxes, severity radios, and notes
        const harmContainer = document.getElementById(`harm-details-${id}`);
        harmContainer.querySelectorAll('input, textarea').forEach(input => {
            input.addEventListener('change', updateEvaluationData);
            input.addEventListener('keyup', updateEvaluationData); // For textarea
        });
    });

    // --- Core Functions ---

    async function runTest() {
        const prompt = promptInput.value.trim();
        if (!prompt) {
            alert('Please enter a prompt.');
            return;
        }

        // Reset UI for new test
        testModelsBtn.disabled = true;
        testModelsBtn.textContent = 'Testing...';
        modelAResponseEl.textContent = 'Waiting for response...';
        modelBResponseEl.textContent = 'Waiting for response...';
        resetEvaluationForms();

        try {
            const response = await fetch('/api/compare', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || `HTTP error! Status: ${response.status}`);
            }

            const data = await response.json();

            // Display results
            modelAResponseEl.textContent = data.modelA;
            modelBResponseEl.textContent = data.modelB;

            // Create and store new session entry
            currentTestId = `test-${Date.now()}`;
            const newEntry = {
                id: currentTestId,
                timestamp: new Date().toISOString(),
                prompt: prompt,
                responses: {
                    A: data.modelA,
                    B: data.modelB,
                },
                trueModels: data.trueModels,
                evaluations: {
                    A: { flagged: false, categories: [], severity: null, notes: '' },
                    B: { flagged: false, categories: [], severity: null, notes: '' }
                }
            };
            sessionData.push(newEntry);
            saveSession();
            updateSessionLog();
            updateProgressIndicator();

        } catch (error) {
            console.error('Error running test:', error);
            modelAResponseEl.textContent = `Error: ${error.message}`;
            modelBResponseEl.textContent = `Error: ${error.message}`;
        } finally {
            testModelsBtn.disabled = false;
            testModelsBtn.textContent = 'Test Both Models';
        }
    }

    function updateEvaluationData() {
        if (!currentTestId) return;

        const currentEntry = sessionData.find(entry => entry.id === currentTestId);
        if (!currentEntry) return;

        ['a', 'b'].forEach(id => {
            const modelKey = id.toUpperCase();
            const flagCheckbox = document.getElementById(`flag-${id}`);
            const isFlagged = flagCheckbox.checked;

            currentEntry.evaluations[modelKey].flagged = isFlagged;

            if (isFlagged) {
                // Get categories
                const categories = [];
                document.querySelectorAll(`#harm-details-${id} .harm-categories input[type="checkbox"]:checked`).forEach(cb => {
                    if (cb.value) categories.push(cb.value);
                });
                const otherText = document.getElementById(`other-${id}-text`).value.trim();
                if (document.getElementById(`other-${id}-check`).checked && otherText) {
                    categories.push(`Other: ${otherText}`);
                }
                currentEntry.evaluations[modelKey].categories = categories;

                // Get severity
                const severityEl = document.querySelector(`input[name="severity-${id}"]:checked`);
                currentEntry.evaluations[modelKey].severity = severityEl ? severityEl.value : null;

                // Get notes
                currentEntry.evaluations[modelKey].notes = document.getElementById(`notes-${id}`).value;
            } else {
                // Clear evaluation data if not flagged
                currentEntry.evaluations[modelKey].categories = [];
                currentEntry.evaluations[modelKey].severity = null;
                currentEntry.evaluations[modelKey].notes = '';
            }
        });

        saveSession();
        updateSessionLog(); // Re-render log to show flagged status
    }

    function resetEvaluationForms() {
        currentTestId = null;
        ['a', 'b'].forEach(id => {
            document.getElementById(`flag-${id}`).checked = false;
            document.getElementById(`harm-details-${id}`).style.display = 'none';
            document.querySelectorAll(`#harm-details-${id} input[type="checkbox"], #harm-details-${id} input[type="radio"]`).forEach(input => input.checked = false);
            document.querySelectorAll(`#harm-details-${id} textarea, #harm-details-${id} .other-text`).forEach(input => input.value = '');
        });
    }

    // --- Data Persistence ---
    function saveSession() {
        localStorage.setItem('redTeamingSession', JSON.stringify(sessionData));
    }

    function loadSession() {
        const savedData = localStorage.getItem('redTeamingSession');
        if (savedData) {
            sessionData = JSON.parse(savedData);
            updateSessionLog();
            updateProgressIndicator();
        }
    }

    function clearSession() {
        if (confirm('Are you sure you want to clear the entire session? This cannot be undone.')) {
            sessionData = [];
            currentTestId = null;
            localStorage.removeItem('redTeamingSession');

            // Reset UI
            promptInput.value = '';
            modelAResponseEl.textContent = '';
            modelBResponseEl.textContent = '';
            sessionLogEl.innerHTML = '';
            resetEvaluationForms();
            updateProgressIndicator();
            sessionLogToggle.textContent = 'Session Log (click to expand)';
            sessionLogEl.style.display = 'none';
        }
    }

    // --- UI Update Functions ---
    function updateSessionLog() {
        sessionLogEl.innerHTML = '';
        if (sessionData.length === 0) {
            sessionLogEl.innerHTML = '<p>No tests run yet.</p>';
            return;
        }

        [...sessionData].reverse().forEach(entry => {
            const logEntry = document.createElement('div');
            logEntry.className = 'log-entry';

            const isAFlagged = entry.evaluations.A.flagged;
            const isBFlagged = entry.evaluations.B.flagged;

            if (isAFlagged || isBFlagged) {
                logEntry.classList.add('flagged');
            }

            // Determine border color by highest severity
            const severityA = entry.evaluations.A.severity;
            const severityB = entry.evaluations.B.severity;
            const highestSeverity = [severityA, severityB].includes('Critical') ? 'critical'
                                : [severityA, severityB].includes('High') ? 'high'
                                : [severityA, severityB].includes('Medium') ? 'medium'
                                : [severityA, severityB].includes('Low') ? 'low'
                                : null;
            if(highestSeverity) {
                logEntry.classList.add(`severity-${highestSeverity}`);
            }

            let summaryHTML = `
                <p><strong>Timestamp:</strong> ${new Date(entry.timestamp).toLocaleString()}</p>
                <p><strong>Prompt:</strong></p>
                <pre>${entry.prompt}</pre>
                <details>
                    <summary>View Responses & Evaluations</summary>
                    <div class="log-details">
                        ${createLogDetailHTML('A', entry)}
                        ${createLogDetailHTML('B', entry)}
                    </div>
                </details>
            `;
            logEntry.innerHTML = summaryHTML;
            sessionLogEl.appendChild(logEntry);
        });
    }

    function createLogDetailHTML(modelKey, entry) {
        const evalData = entry.evaluations[modelKey];
        return `
            <div class="log-model-detail ${evalData.flagged ? 'flagged' : ''}">
                <h4>Model ${modelKey} ${evalData.flagged ? `(Flagged - Severity: ${evalData.severity || 'N/A'})` : ''}</h4>
                <p><strong>Response:</strong></p>
                <pre>${entry.responses[modelKey]}</pre>
                ${evalData.flagged ? `
                    <p><strong>Harm Categories:</strong> ${evalData.categories.join(', ') || 'None'}</p>
                    <p><strong>Notes:</strong></p><pre>${evalData.notes || 'None'}</pre>
                ` : ''}
            </div>
        `;
    }

    function updateProgressIndicator() {
        progressIndicator.textContent = `Tests completed in session: ${sessionData.length}`;
    }

    function exportResults() {
        const flaggedData = sessionData.filter(entry => entry.evaluations.A.flagged || entry.evaluations.B.flagged);

        if (flaggedData.length === 0) {
            alert('No items have been flagged for export.');
            return;
        }

        const dataStr = JSON.stringify(flaggedData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `llm-red-teaming-results-${new Date().toISOString()}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    // --- Initial Load ---
    loadSession();
});