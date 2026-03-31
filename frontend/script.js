document.addEventListener('DOMContentLoaded', () => {
    const pcaInputsContainer = document.getElementById('pcaInputsContainer');
    const autoFillBtn = document.getElementById('autoFillBtn');
    const predictionForm = document.getElementById('predictionForm');
    const predictBtn = document.getElementById('predictBtn');
    const btnText = predictBtn.querySelector('.btn-text');
    const spinner = predictBtn.querySelector('.spinner');

    const resultTitle = document.getElementById('resultTitle');
    const resultSub = document.getElementById('resultSub');
    const resultBadge = document.getElementById('resultBadge');
    const scoreValue = document.getElementById('scoreValue');
    const logBody = document.getElementById('logBody');
    const clearLog = document.getElementById('clearLog');

    // Generate V1..V28 inputs
    for (let i = 1; i <= 28; i++) {
        const label = document.createElement('label');
        label.className = 'field';
        label.innerHTML = `<span>V${i}</span><input type="number" step="any" id="V${i}" name="V${i}" required placeholder="0.0" />`;
        pcaInputsContainer.appendChild(label);
    }

    // Auto-fill with fresh random values on every click
    autoFillBtn.addEventListener('click', () => {
        const rand = (min, max) => (Math.random() * (max - min) + min);
        document.getElementById('Scaled_Amount').value = rand(50, 500).toFixed(2);
        document.getElementById('Scaled_Time').value = rand(0, 1).toFixed(2);
        for (let i = 1; i <= 28; i++) {
            const vInput = document.getElementById(`V${i}`);
            vInput.value = rand(-3, 3).toFixed(4);
        }
        addLog('Auto-filled with new random sample.');
    });

    // Form submit handler
    predictionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData(predictionForm);
        const payload = {};
        formData.forEach((value, key) => {
            payload[key] = parseFloat(value);
        });

        try {
            const response = await fetch('http://127.0.0.1:8000/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                addLog(`Error: ${data.detail || 'Server error'}`);
                updateResult('Error', 'Unable to score. Check API logs.', '—', '');
            } else {
                const label = data.label || (data.prediction === 1 ? 'Fraud' : 'Legit');
                const prob = data.fraud_probability ?? 0;
                updateResult(label, label === 'Fraud' ? 'High risk detected.' : 'No fraud signals detected.', prob, label);
                addLog(`Scored: ${label} (p=${prob.toFixed(4)})`);
            }
        } catch (err) {
            addLog('Network error: cannot reach API.');
            updateResult('Offline', 'API not reachable at 127.0.0.1:8000.', '—', '');
        } finally {
            setLoading(false);
        }
    });

    clearLog.addEventListener('click', () => {
        logBody.textContent = '';
    });

    function setLoading(state) {
        predictBtn.disabled = state;
        if (state) {
            btnText.textContent = 'Scoring...';
            spinner.classList.remove('hidden');
        } else {
            btnText.textContent = 'Predict';
            spinner.classList.add('hidden');
        }
    }

    function updateResult(title, sub, prob, label) {
        resultTitle.textContent = title;
        resultSub.textContent = sub;
        const isNumber = typeof prob === 'number';
        scoreValue.textContent = isNumber ? `${(prob * 100).toFixed(2)}%` : prob;

        resultBadge.textContent = label || '—';
        resultBadge.classList.remove('safe', 'risk');
        if (label === 'Fraud') resultBadge.classList.add('risk');
        else if (label === 'Legit') resultBadge.classList.add('safe');
    }

    function addLog(message) {
        const ts = new Date().toLocaleTimeString();
        const entry = `[${ts}] ${message}\n`;
        logBody.textContent = entry + logBody.textContent;
    }
});
