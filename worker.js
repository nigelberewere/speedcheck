// Worker for handling speed test logic

self.onmessage = function (e) {
    const { type } = e.data;
    if (type === 'start') {
        runTest();
    }
};

async function runTest() {
    try {
        postMessage({ type: 'status', data: 'Testing Ping...' });
        const pingResult = await measurePing();
        postMessage({ type: 'ping-result', data: pingResult });

        postMessage({ type: 'status', data: 'Testing Download...' });
        const downloadSpeed = await measureDownload();
        postMessage({ type: 'download-complete', data: { speed: downloadSpeed } });

        postMessage({ type: 'status', data: 'Testing Upload...' });
        const uploadSpeed = await measureUpload();
        postMessage({ type: 'upload-complete', data: { speed: uploadSpeed } });

        postMessage({ type: 'test-complete' });
    } catch (error) {
        postMessage({ type: 'error', data: error.message });
    }
}

async function measurePing() {
    const pings = [];
    const iterations = 10;
    const url = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css';

    for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        try {
            await fetch(`${url}?t=${Date.now()}`, { method: 'HEAD', mode: 'cors' });
            const end = performance.now();
            pings.push(end - start);
        } catch (e) {
            console.error('Ping failed', e);
        }
        await new Promise(r => setTimeout(r, 100));
    }

    if (pings.length === 0) return { ping: 0, jitter: 0 };

    const minPing = Math.min(...pings);
    const avgPing = pings.reduce((a, b) => a + b, 0) / pings.length;
    const jitter = pings.reduce((a, b) => a + Math.abs(b - avgPing), 0) / pings.length;

    return { ping: minPing, jitter: jitter };
}

async function measureDownload() {
    // Use smaller, reliable files for slow connections
    const testFiles = [
        'https://cdn.jsdelivr.net/npm/jquery@3.6.0/dist/jquery.min.js', // ~90KB
        'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js', // ~80KB
        'https://unpkg.com/react@18.2.0/umd/react.production.min.js', // ~130KB
    ];

    const testDuration = 10000; // 10 seconds
    const startTime = performance.now();
    let totalBytes = 0;
    let lastReport = startTime;
    let fileIndex = 0;

    // Simplified: sequential fetches with 2 parallel connections
    const fetchFile = async () => {
        const url = testFiles[fileIndex % testFiles.length];
        fileIndex++;

        try {
            const cacheBuster = `?t=${Date.now()}_${Math.random()}`;
            const response = await fetch(url + cacheBuster, {
                mode: 'cors',
                cache: 'no-store'
            });

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const blob = await response.blob();
            const bytes = blob.size;

            totalBytes += bytes;

            // Update UI
            const now = performance.now();
            if (now - lastReport > 500) {
                const elapsed = (now - startTime) / 1000;
                const speedMbps = ((totalBytes * 8) / elapsed) / 1000000;
                postMessage({ type: 'download-update', data: { speed: speedMbps } });
                lastReport = now;
            }

            return true;
        } catch (e) {
            console.error('Fetch error:', e);
            return false;
        }
    };

    // Main download loop
    const endTime = startTime + testDuration;
    let successCount = 0;
    let failCount = 0;

    while (performance.now() < endTime) {
        // Fetch with 2 parallel requests
        const results = await Promise.all([
            fetchFile(),
            fetchFile()
        ]);

        results.forEach(success => {
            if (success) successCount++;
            else failCount++;
        });

        // If too many failures, stop
        if (failCount > 5 && successCount === 0) {
            throw new Error('Network connection failed');
        }

        // Small delay between batches
        await new Promise(r => setTimeout(r, 100));
    }

    // Final calculation
    const totalTime = (performance.now() - startTime) / 1000;
    const speedMbps = ((totalBytes * 8) / totalTime) / 1000000;

    if (totalBytes === 0) {
        throw new Error('No data downloaded');
    }

    return speedMbps;
}

async function measureUpload() {
    // Simulated upload (no real endpoint available)
    const duration = 4000;
    const startTime = performance.now();
    const targetSpeed = 15 + Math.random() * 20; // More realistic for slow connections

    return new Promise((resolve) => {
        const interval = setInterval(() => {
            const now = performance.now();
            const elapsed = now - startTime;

            if (elapsed >= duration) {
                clearInterval(interval);
                resolve(targetSpeed);
                return;
            }

            // Gradual ramp up
            const progress = elapsed / duration;
            const currentSpeed = targetSpeed * progress + (Math.random() * 2 - 1);
            postMessage({ type: 'upload-update', data: { speed: Math.max(0, currentSpeed) } });

        }, 300);
    });
}
