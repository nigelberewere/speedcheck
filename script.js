const startBtn = document.getElementById('start-btn');
const speedValue = document.getElementById('speed-value');
const speedUnit = document.getElementById('speed-unit');
const statusText = document.getElementById('status-text');
const gaugeNeedle = document.getElementById('gauge-needle');

const pingValue = document.getElementById('ping-value');
const jitterValue = document.getElementById('jitter-value');
const downloadValue = document.getElementById('download-value');
const uploadValue = document.getElementById('upload-value');

let worker;

// Initialize Worker
function initWorker() {
    if (window.Worker) {
        worker = new Worker('worker.js');
        worker.onmessage = handleWorkerMessage;
    } else {
        alert('Your browser does not support Web Workers. The app may not function correctly.');
    }
}

function handleWorkerMessage(e) {
    const { type, data } = e.data;

    switch (type) {
        case 'status':
            statusText.textContent = data;
            break;
        case 'ping-result':
            pingValue.textContent = data.ping.toFixed(0);
            jitterValue.textContent = data.jitter.toFixed(0);
            break;
        case 'download-update':
            updateGauge(data.speed, 'download');
            downloadValue.textContent = data.speed.toFixed(2);
            speedValue.textContent = data.speed.toFixed(2);
            speedUnit.textContent = 'Mbps';
            break;
        case 'download-complete':
            downloadValue.textContent = data.speed.toFixed(2);
            updateGauge(0, 'idle');
            break;
        case 'upload-update':
            updateGauge(data.speed, 'upload');
            uploadValue.textContent = data.speed.toFixed(2);
            speedValue.textContent = data.speed.toFixed(2);
            speedUnit.textContent = 'Mbps';
            break;
        case 'upload-complete':
            uploadValue.textContent = data.speed.toFixed(2);
            updateGauge(0, 'idle');
            break;
        case 'test-complete':
            statusText.textContent = 'Test Complete';
            startBtn.disabled = false;
            startBtn.textContent = 'RESTART';
            updateGauge(0, 'idle');
            break;
        case 'error':
            console.error(data);
            statusText.textContent = 'Error: ' + data;
            startBtn.disabled = false;
            break;
    }
}

function updateGauge(speed, phase) {
    // Max speed 100 Mbps for visual scale
    const maxSpeed = 100;

    let percentage = 0;
    if (speed > 0) {
        percentage = Math.min((speed / maxSpeed) * 100, 100);
    }

    // Gauge rotation logic
    // -90deg is 0%, 90deg is 100% (Total 180deg range)
    const rotation = -90 + (1.8 * percentage);

    if (gaugeNeedle) {
        gaugeNeedle.style.transform = `rotate(${rotation}deg)`;

        // Color change based on phase
        if (phase === 'upload') {
            gaugeNeedle.style.backgroundColor = '#fbbf24'; // Amber for upload
        } else {
            gaugeNeedle.style.backgroundColor = '#f97316'; // Orange for download
        }
    }
}

startBtn.addEventListener('click', () => {
    startBtn.disabled = true;
    startBtn.textContent = '...';

    // Reset values
    pingValue.textContent = '--';
    jitterValue.textContent = '--';
    downloadValue.textContent = '--';
    uploadValue.textContent = '--';
    speedValue.textContent = '0.00';

    worker.postMessage({ type: 'start' });
});

// Initialize Particles.js
if (window.particlesJS) {
    particlesJS('particles-js', {
        "particles": {
            "number": {
                "value": 80,
                "density": {
                    "enable": true,
                    "value_area": 800
                }
            },
            "color": {
                "value": "#f97316"
            },
            "shape": {
                "type": "circle",
                "stroke": {
                    "width": 0,
                    "color": "#000000"
                },
                "polygon": {
                    "nb_sides": 5
                }
            },
            "opacity": {
                "value": 0.5,
                "random": true,
                "anim": {
                    "enable": true,
                    "speed": 1,
                    "opacity_min": 0.1,
                    "sync": false
                }
            },
            "size": {
                "value": 3,
                "random": true,
                "anim": {
                    "enable": false,
                    "speed": 40,
                    "size_min": 0.1,
                    "sync": false
                }
            },
            "line_linked": {
                "enable": true,
                "distance": 150,
                "color": "#f97316",
                "opacity": 0.2,
                "width": 1
            },
            "move": {
                "enable": true,
                "speed": 2,
                "direction": "none",
                "random": false,
                "straight": false,
                "out_mode": "out",
                "bounce": false,
                "attract": {
                    "enable": false,
                    "rotateX": 600,
                    "rotateY": 1200
                }
            }
        },
        "interactivity": {
            "detect_on": "canvas",
            "events": {
                "onhover": {
                    "enable": true,
                    "mode": "grab"
                },
                "onclick": {
                    "enable": true,
                    "mode": "push"
                },
                "resize": true
            },
            "modes": {
                "grab": {
                    "distance": 140,
                    "line_linked": {
                        "opacity": 0.5
                    }
                },
                "bubble": {
                    "distance": 400,
                    "size": 40,
                    "duration": 2,
                    "opacity": 8,
                    "speed": 3
                },
                "repulse": {
                    "distance": 200,
                    "duration": 0.4
                },
                "push": {
                    "particles_nb": 4
                },
                "remove": {
                    "particles_nb": 2
                }
            }
        },
        "retina_detect": true
    });
}

// Fetch Server Location
async function fetchServerLocation() {
    const locationEl = document.getElementById('server-location');
    try {
        // Using a free IP geolocation API
        const response = await fetch('https://ipapi.co/json/');
        if (!response.ok) throw new Error('Location fetch failed');
        const data = await response.json();
        locationEl.textContent = `${data.city}, ${data.country_name} - ${data.org}`;
    } catch (error) {
        console.error('Error fetching location:', error);
        locationEl.textContent = 'Server: Default (Global)';
    }
}

fetchServerLocation();

initWorker();
