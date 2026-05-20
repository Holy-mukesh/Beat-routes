/* ═══════════════════════════════════════════════════════════
   BEAT ROUTES — script.js
   Smart Traffic Management & Route Optimization
   APIs used:
     • Nominatim (OpenStreetMap) — free geocoding / autocomplete
     • OSRM (Project OSRM demo server) — free routing
     • Leaflet.js — interactive map
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ── API CONFIGURATION BASE PATH ──
// Use 'http://localhost:3000' for browser execution.
// Change to your computer's private IP (e.g. 'http://192.168.1.50:3000') when deploying to a mobile device.
const API_BASE_URL = 'http://localhost:3000';

/* ──────────────────────────────────────────────────────────
   1. UTILITY HELPERS
────────────────────────────────────────────────────────── */

/**
 * Select a single DOM element (throws if not found in debug mode)
 * @param {string} selector
 * @param {Document|Element} [ctx=document]
 */
const $ = (selector, ctx = document) => ctx.querySelector(selector);

/**
 * Select multiple DOM elements and return as an Array
 * @param {string} selector
 * @param {Document|Element} [ctx=document]
 */
const $$ = (selector, ctx = document) => [...ctx.querySelectorAll(selector)];

/**
 * Debounce — delays fn execution until after `wait` ms have passed
 * since the last invocation. Used for autocomplete inputs.
 * @param {Function} fn
 * @param {number} wait
 */
function debounce(fn, wait = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), wait);
    };
}

/**
 * Add/remove the .hidden class
 */
const show = el => el && el.classList.remove('hidden');
const hide = el => el && el.classList.add('hidden');

/* ──────────────────────────────────────────────────────────
   2. TOAST NOTIFICATIONS
────────────────────────────────────────────────────────── */

const toastContainer = $('#toast-container');

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'info'|'success'|'error'|'warning'} [type='info']
 * @param {number} [duration=4000] ms before auto-dismiss
 */
function showToast(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.textContent = message;
    toastContainer.appendChild(toast);

    // Auto-dismiss
    setTimeout(() => {
        toast.classList.add('toast-out');
        // Remove from DOM after animation
        toast.addEventListener('animationend', () => toast.remove(), { once: true });
        // Fallback removal
        setTimeout(() => toast.remove(), 500);
    }, duration);
}

/* ──────────────────────────────────────────────────────────
   3. LOADING OVERLAY
────────────────────────────────────────────────────────── */

const loadingOverlay = $('#loading-overlay');

function showLoading() { show(loadingOverlay); }
function hideLoading() { hide(loadingOverlay); }

/* ──────────────────────────────────────────────────────────
   4. LIVE CLOCK
────────────────────────────────────────────────────────── */

const clockTimeEl  = $('#clock-time');
const clockDateEl  = $('#clock-date');
const footerYearEl = $('#footer-year');

const DAYS   = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

function updateClock() {
    const now = new Date();

    // HH:MM:SS
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    clockTimeEl.textContent = `${hh}:${mm}:${ss}`;

    // DAY, DD MON YYYY
    const day  = DAYS[now.getDay()];
    const date = String(now.getDate()).padStart(2, '0');
    const mon  = MONTHS[now.getMonth()];
    const yr   = now.getFullYear();
    clockDateEl.textContent = `${day}, ${date} ${mon} ${yr}`;

    // Footer year
    if (footerYearEl) footerYearEl.textContent = yr;

    // Update last-sync indicator
    const syncEl = $('#last-sync');
    if (syncEl) syncEl.textContent = `${hh}:${mm}:${ss}`;
}

// Start clock immediately and refresh every second
updateClock();
setInterval(updateClock, 1000);

/* ──────────────────────────────────────────────────────────
   5. HERO PARTICLES
────────────────────────────────────────────────────────── */

(function spawnParticles() {
    const container = $('#particles-container');
    if (!container) return;

    const PARTICLE_COUNT = 40;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = document.createElement('div');
        p.className = 'particle';

        // Random horizontal position
        p.style.left   = `${Math.random() * 100}%`;

        // Random size (1–4 px)
        const size = 1 + Math.random() * 3;
        p.style.width  = `${size}px`;
        p.style.height = `${size}px`;

        // Random animation duration (8–20 s) and delay
        p.style.animationDuration = `${8 + Math.random() * 12}s`;
        p.style.animationDelay    = `-${Math.random() * 15}s`;

        // Alternate colours between cyan and green
        if (Math.random() > 0.6) {
            p.style.background = 'var(--accent-green)';
        }

        container.appendChild(p);
    }
})();

/* ──────────────────────────────────────────────────────────
   6. NAVBAR — SCROLL EFFECT & ACTIVE LINK HIGHLIGHT
────────────────────────────────────────────────────────── */

const navbar   = $('#navbar');
const navLinks = $$('.nav-link');

// Sections to track for active state
const sections = $$('section[id]');

// Add 'scrolled' class to navbar on scroll
window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }

    // Highlight active nav link based on visible section
    highlightActiveNav();
}, { passive: true });

function highlightActiveNav() {
    let currentSection = '';
    const scrollY = window.scrollY + 100; // offset for navbar height

    sections.forEach(section => {
        const top    = section.offsetTop;
        const height = section.offsetHeight;
        if (scrollY >= top && scrollY < top + height) {
            currentSection = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.dataset.section === currentSection) {
            link.classList.add('active');
        }
    });
}

/* ──────────────────────────────────────────────────────────
   7. HAMBURGER MENU (MOBILE)
────────────────────────────────────────────────────────── */

const hamburgerBtn = $('#hamburger-btn');
const navLinksEl   = $('#nav-links');

hamburgerBtn.addEventListener('click', () => {
    const isOpen = navLinksEl.classList.toggle('open');
    hamburgerBtn.setAttribute('aria-expanded', isOpen);
    hamburgerBtn.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
});

// Close menu when a nav link is clicked
navLinksEl.addEventListener('click', e => {
    if (e.target.classList.contains('nav-link')) {
        navLinksEl.classList.remove('open');
        hamburgerBtn.setAttribute('aria-expanded', 'false');
        hamburgerBtn.setAttribute('aria-label', 'Open menu');
    }
});

/* ──────────────────────────────────────────────────────────
   8. ANIMATED STAT COUNTERS (HERO SECTION)
────────────────────────────────────────────────────────── */

const STAT_TARGETS = {
    'stat-routes':   { end: 142, suffix: 'K+' },
    'stat-cities':   { end: 58,  suffix: '+'  },
    'stat-accuracy': { end: 97,  suffix: '%'  },
    'stat-time':     { end: 120, suffix: 'ms' },
};

// Animate a number from 0 to `end` over `duration` ms
function animateCounter(el, end, duration = 2000) {
    const start     = 0;
    const startTime = performance.now();

    function step(currentTime) {
        const elapsed  = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease-out quad
        const value    = Math.round(start + (end - start) * (1 - Math.pow(1 - progress, 3)));
        el.textContent = value;
        if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
}

// Trigger counters when hero is visible (IntersectionObserver)
const heroSection = $('#home');

const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            Object.entries(STAT_TARGETS).forEach(([id]) => {
                const el = $(`#${id}`);
                if (el) animateCounter(el, STAT_TARGETS[id].end);
            });
            counterObserver.unobserve(heroSection);
        }
    });
}, { threshold: 0.3 });

if (heroSection) counterObserver.observe(heroSection);



/* ──────────────────────────────────────────────────────────
   10. LEAFLET MAP INITIALISATION
────────────────────────────────────────────────────────── */

let map           = null;  // Leaflet map instance
let routeLayer    = null;  // Current route polyline layer
let markersLayer  = null;  // Layer group for start / end markers
let userLocationMarker = null;  // User's Geolocation marker (separate from markersLayer)

/**
 * Initialise the Leaflet map centred on the user's location
 * (or India as a fallback) and place a marker there.
 * Called once on page load so the map is always visible.
 */
function initMap() {
    if (map) return; // Already initialised

    map = L.map('map', {
        zoomControl: true,
        attributionControl: true,
    });

    // OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        errorTileUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAAZdEVYdFNvZnR3YXJlAHBhaW50Lm5ldCA0LjAuMjHxIGmVAAAADUlEQVR4nO3BMQEAAADCoPVP7WsIowAAAAAAAAAAAAAAAAAAAAAAAv+A8gAABTkJvsQAAAAASUVORK5CYII=',
    }).addTo(map);

    // Hide "awaiting coordinates" placeholder immediately
    if (mapPlaceholder) hide(mapPlaceholder);

    // Marker layer group (for start / end route markers — not user pin)
    markersLayer = L.layerGroup().addTo(map);

    // Try to get user's actual location via the browser Geolocation API
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            pos => {
                const { latitude: lat, longitude: lon } = pos.coords;

                // setView + invalidateSize ensure the container realises
                // its real size before Leaflet draws the tiles/marker.
                map.setView([lat, lon], 13);
                map.invalidateSize({ animate: false });

                // user-location pin — added directly to map, NOT to
                // markersLayer, so it survives any call to clearMapLayers().
                if (userLocationMarker) map.removeLayer(userLocationMarker);
                userLocationMarker = L.marker([lat, lon], {
                    icon: createCustomIcon('green'),
                    title: '📍 Your Location',
                }).bindPopup('<b>📍 YOUR LOCATION</b>');
                userLocationMarker.addTo(map);
                userLocationMarker.openPopup();

                showToast('✓ Location found — map centred on your position.', 'success', 4000);
            },
            () => {
                // Permission denied or error — fall back to Chennai
                map.setView([13.0827, 80.2707], 12);
                showToast('⚠ Location access denied. Showing Chennai region.', 'warning', 5000);
            },
            { timeout: 8000, maximumAge: 600000 }
        );
    } else {
        map.setView([13.0827, 80.2707], 12);
    }
}

/* ──────────────────────────────────────────────────────────
   11. CUSTOM MARKER ICONS
────────────────────────────────────────────────────────── */

/**
 * Creates a premium glowing custom cyberpunk Leaflet DivIcon
 * @param {'green'|'cyan'} color
 */
function createCustomIcon(color) {
    const colorHex = color === 'green' ? 'var(--accent-green)' : 'var(--accent-blue)';
    const glowHex = color === 'green' ? 'rgba(63, 185, 80, 0.4)' : 'rgba(88, 166, 255, 0.4)';
    
    const html = `
        <div class="custom-marker" style="display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative;">
            <div class="marker-glow" style="position: absolute; width: 30px; height: 30px; border-radius: 50%; background: ${glowHex}; filter: blur(6px); transform: translateY(-5px); animation: markerPulse 2s infinite;"></div>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="z-index: 1;">
                <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2ZM12 11.5C10.62 11.5 9.5 10.38 9.5 9C9.5 7.62 10.62 6.5 12 6.5C13.38 6.5 14.5 7.62 14.5 9C14.5 10.38 13.38 11.5 12 11.5Z" fill="${colorHex}" stroke="#0d1117" stroke-width="1.5"/>
            </svg>
        </div>
    `;
    
    return L.divIcon({
        html: html,
        className: 'custom-leaflet-icon',
        iconSize: [30, 42],
        iconAnchor: [15, 38],
        popupAnchor: [0, -30]
    });
}

/* ──────────────────────────────────────────────────────────
   12. GEOCODING ENGINE
────────────────────────────────────────────────────────── */

/**
 * Geocodes a query string to coordinates using Nominatim API.
 * Biased towards Chennai, India.
 * @param {string} query
 * @returns {Promise<{lat: number, lon: number, displayName: string}|null>}
 */
async function geocode(query) {
    const cleanQuery = query.toLowerCase().trim();
    // Check local presets first
    if (typeof chennaiPresets !== 'undefined') {
        const localMatch = chennaiPresets.find(p => p.name.toLowerCase() === cleanQuery);
        if (localMatch) {
            return {
                lat: localMatch.lat,
                lon: localMatch.lon,
                displayName: `${localMatch.name}, Chennai, Tamil Nadu, India`
            };
        }
    }

    try {
        // We bias searches towards Chennai (using a viewbox covering Chennai)
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&viewbox=80.0,13.3,80.4,12.7&bounded=0`;
        const response = await fetch(url, {
            headers: { 'Accept-Language': 'en', 'User-Agent': 'BeatRoutes/2.0' }
        });
        if (!response.ok) return null;
        const data = await response.json();
        if (data.length === 0) return null;
        return {
            lat: parseFloat(data[0].lat),
            lon: parseFloat(data[0].lon),
            displayName: data[0].display_name
        };
    } catch (err) {
        console.error('[BeatRoutes] Geocode failed:', err);
        return null;
    }
}

/* ──────────────────────────────────────────────────────────
   13. ROUTING ENGINE
────────────────────────────────────────────────────────── */

/**
 * Calculates optimal driving route between two points using OSRM API.
 * @param {{lat: number, lon: number}} origin
 * @param {{lat: number, lon: number}} destination
 * @returns {Promise<{geometry: number[][], distanceKm: number, durationMin: number}>}
 */
async function getRoute(origin, destination) {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Routing server is temporarily unresponsive.');
    const data = await response.json();
    if (!data.routes || data.routes.length === 0) {
        throw new Error('Could not find a driving route between these locations.');
    }
    const route = data.routes[0];
    // Map OSRM coordinates [lon, lat] to Leaflet coordinates [lat, lon]
    const geometry = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
    return {
        geometry: geometry,
        distanceKm: route.distance / 1000,
        durationMin: route.duration / 60
    };
}

/* ──────────────────────────────────────────────────────────
   14. ROUTE PLANNER — VARIABLE DECLARATIONS
   ────────────────────────────────────────────────────────── */

const fromInput      = $('#from-input');
const toInput        = $('#to-input');
const findRouteBtn   = $('#find-route-btn');
const clearRouteBtn  = $('#clear-route-btn');
const swapBtn        = $('#swap-btn');
const routeResult    = $('#route-result');
const mapPlaceholder = $('#map-placeholder');
const mapOverlay     = $('#map-overlay');

// Set up autocomplete for both inputs
setupAutocomplete('from-input', 'from-suggestions', () => {});
setupAutocomplete('to-input',   'to-suggestions',   () => {});

findRouteBtn.addEventListener('click', findRoute);
fromInput.addEventListener('keydown', e => { if (e.key === 'Enter') findRoute(); });
toInput.addEventListener(  'keydown', e => { if (e.key === 'Enter') findRoute(); });

/* ──────────────────────────────────────────────────────────
   15. FIND ROUTE
   ────────────────────────────────────────────────────────── */

async function findRoute() {
    const fromVal = fromInput.value.trim();
    const toVal   = toInput.value.trim();

    if (!fromVal) {
        showToast('⚠ Please enter an origin location.', 'error');
        fromInput.focus();
        return;
    }
    if (!toVal) {
        showToast('⚠ Please enter a destination location.', 'error');
        toInput.focus();
        return;
    }
    if (fromVal.toLowerCase() === toVal.toLowerCase()) {
        showToast('⚠ Origin and destination cannot be the same location.', 'warning');
        return;
    }

    showLoading();
    hide(routeResult);
    findRouteBtn.disabled = true;
    findRouteBtn.textContent = '⟳ CALCULATING…';

    try {
        let originCoords      = fromInput._getCoords();
        let destinationCoords = toInput._getCoords();

        if (!originCoords) {
            originCoords = await geocode(fromVal);
            if (!originCoords) {
                throw new Error(`Could not find location: "${fromVal}". Try being more specific.`);
            }
        }
        if (!destinationCoords) {
            destinationCoords = await geocode(toVal);
            if (!destinationCoords) {
                throw new Error(`Could not find location: "${toVal}". Try being more specific.`);
            }
        }

        const routeData = await getRoute(originCoords, destinationCoords);
        clearMapLayers();

        hide(mapPlaceholder);
        show(mapOverlay);

        // Draw route polyline
        routeLayer = L.polyline(routeData.geometry, {
            color:     '#58a6ff',
            weight:    5,
            opacity:   0.9,
            lineCap:   'round',
            lineJoin:  'round',
            className: 'route-polyline',
        }).addTo(map);

        // Subtle inner glow line
        L.polyline(routeData.geometry, {
            color:   'rgba(255,255,255,0.18)',
            weight:  2,
            opacity: 1,
        }).addTo(markersLayer);

        // Origin marker
        const originMarker = L.marker([originCoords.lat, originCoords.lon], {
            icon:  createCustomIcon('green'),
            title: `Origin: ${fromVal}`,
        }).bindPopup(
            `<b>🟢 ORIGIN</b><br>${originCoords.displayName.split(',').slice(0, 3).join(', ')}`
        ).addTo(markersLayer);

        // Destination marker
        const destMarker = L.marker([destinationCoords.lat, destinationCoords.lon], {
            icon:  createCustomIcon('cyan'),
            title: `Destination: ${toVal}`,
        }).bindPopup(
            `<b>🔵 DESTINATION</b><br>${destinationCoords.displayName.split(',').slice(0, 3).join(', ')}`
        ).addTo(markersLayer);

        originMarker.openPopup();
        setTimeout(() => destMarker.openPopup(), 1200);

        // Fit map to the route
        const bounds = L.latLngBounds(routeData.geometry);
        map.fitBounds(bounds, { padding: [50, 50] });

        displayRouteResult(fromVal, toVal, routeData);
        
        // Fetch live premium traffic analytics from our Express backend
        fetchBackendTraffic(originCoords, destinationCoords, fromVal, toVal);

        showToast(`✓ Route found: ${formatDistance(routeData.distanceKm)} in ${formatDuration(routeData.durationMin)}.`, 'success');

    } catch (err) {
        hideLoading();
        showToast(`✕ ${err.message}`, 'error', 6000);
        console.error('[BeatRoutes] Route error:', err);
    } finally {
        hideLoading();
        findRouteBtn.disabled    = false;
        findRouteBtn.innerHTML   = '<span class="btn-icon">🛰</span> FIND ROUTE';
    }
}

/* ──────────────────────────────────────────────────────────
   15b. DISPLAY ROUTE RESULT CARD
   ────────────────────────────────────────────────────────── */

function displayRouteResult(from, to, { distanceKm, durationMin }) {
    $('#result-distance').textContent = formatDistance(distanceKm);
    $('#result-time').textContent     = formatDuration(durationMin);
    $('#path-from').textContent       = from;
    $('#path-to').textContent         = to;

    const trafficEl  = $('#result-traffic');
    const traffic    = getTrafficLevel(distanceKm, durationMin);
    trafficEl.textContent = traffic.label;
    trafficEl.className   = `result-value result-traffic ${traffic.class}`;

    $('#result-type').textContent = distanceKm > 200 ? 'HIGHWAY' :
                                   distanceKm > 50  ? 'ARTERIAL' : 'LOCAL';

    show(routeResult);
}

/* ──────────────────────────────────────────────────────────
   15c. FETCH LIVE PREMIUM TRAFFIC ANALYTICS
   ────────────────────────────────────────────────────────── */

async function fetchBackendTraffic(origin, destination, originName, destName) {
    const statusBadge = $('#server-status');
    const panel = $('#traffic-analytics');
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/traffic-details`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                origin: {
                    lat: origin.lat,
                    lon: origin.lon,
                    name: originName
                },
                destination: {
                    lat: destination.lat,
                    lon: destination.lon,
                    name: destName
                }
            })
        });

        if (!response.ok) {
            throw new Error(`Server returned error status: ${response.status}`);
        }

        const data = await response.json();
        
        // Update connection status badge
        if (statusBadge) {
            statusBadge.classList.remove('offline');
            $('.status-text', statusBadge).textContent = 'SERVER ONLINE';
        }

        // Populate and render dashboard elements
        renderTrafficDashboard(data);
        
        // Reveal the traffic dashboard
        show(panel);

    } catch (error) {
        console.warn('[BeatRoutes] Live traffic backend connection failed:', error);
        
        // Show server offline state
        if (statusBadge) {
            statusBadge.classList.add('offline');
            $('.status-text', statusBadge).textContent = 'SERVER OFFLINE';
        }
        
        // Hide panel and warn user gracefully
        hide(panel);
        showToast('⚠ Live traffic analytics server is currently offline. Map routes resolved using standard demo mode.', 'warning', 5000);
    }
}

/* ──────────────────────────────────────────────────────────
   15d. RENDER TRAFFIC DASHBOARD VALUES
   ────────────────────────────────────────────────────────── */

function renderTrafficDashboard(data) {
    // 1. Update Dial Congestion Index Gauge
    const gaugeValEl = $('#gauge-value');
    const gaugeFillPath = $('#gauge-fill-path');
    if (gaugeValEl) {
        gaugeValEl.textContent = `${data.congestionIndex}%`;
    }
    if (gaugeFillPath) {
        // Calculate offset (SVG circle radius = 42, circumference = 263.89)
        const circumference = 263.89;
        const offset = circumference - (data.congestionIndex / 100) * circumference;
        gaugeFillPath.style.strokeDashoffset = offset;
        
        // Set threshold class colors
        gaugeFillPath.classList.remove('low', 'med', 'high');
        if (data.congestionIndex > 70) {
            gaugeFillPath.classList.add('high');
        } else if (data.congestionIndex > 35) {
            gaugeFillPath.classList.add('med');
        } else {
            gaugeFillPath.classList.add('low');
        }
    }

    // 1b. Update Live Weather Telemetry (Zero-Cost Live Environment Metric)
    if (data.weather) {
        const wIcon = $('#weather-icon');
        const wTemp = $('#weather-temp');
        const wCond = $('#weather-cond');
        const wRain = $('#weather-rain');
        const wImpact = $('#weather-impact');

        if (wIcon) wIcon.textContent = data.weather.icon || '☀️';
        if (wTemp) wTemp.textContent = `${data.weather.temp}°C`;
        if (wCond) wCond.textContent = (data.weather.condition || 'CLEAR SKIES').toUpperCase();
        if (wRain) wRain.textContent = `${(data.weather.rain || 0).toFixed(1)} mm`;
        if (wImpact) {
            const pct = data.weather.impact;
            wImpact.textContent = pct > 0 ? `+${pct}% Delay` : 'Nominal';
            
            wImpact.classList.remove('delay-low', 'delay-med', 'delay-high');
            if (pct >= 40) {
                wImpact.classList.add('delay-high');
            } else if (pct > 5) {
                wImpact.classList.add('delay-med');
            } else {
                wImpact.classList.add('delay-low');
            }
        }
    }

    // 2. Delay & Density Level
    const delayEl = $('#delay-value');
    if (delayEl) {
        delayEl.textContent = data.delayMinutes > 0 ? `+${data.delayMinutes} min` : '0 min';
        delayEl.className = 'mini-value ' + (data.delayMinutes > 8 ? 'text-red' : '');
    }
    const densityEl = $('#density-value');
    if (densityEl) {
        densityEl.textContent = data.density.toUpperCase();
        densityEl.className = 'mini-value result-traffic ' + data.density.toLowerCase();
    }

    // 3. Velocity Comparison Bars
    const curSpeedValEl = $('#current-speed-val');
    const freeSpeedValEl = $('#free-flow-speed-val');
    const curSpeedBar = $('#current-speed-bar');
    const freeSpeedBar = $('#free-flow-speed-bar');

    if (curSpeedValEl) curSpeedValEl.textContent = `${data.averageSpeedKmh} km/h`;
    if (freeSpeedValEl) freeSpeedValEl.textContent = `${data.freeFlowSpeedKmh} km/h`;

    const maxSpeed = Math.max(1, data.freeFlowSpeedKmh, data.averageSpeedKmh);
    if (curSpeedBar) {
        const curPct = (data.averageSpeedKmh / maxSpeed) * 100;
        curSpeedBar.style.width = `${curPct}%`;
    }
    if (freeSpeedBar) {
        const freePct = (data.freeFlowSpeedKmh / maxSpeed) * 100;
        freeSpeedBar.style.width = `${freePct}%`;
    }

    // 4. Populate Localized Bottlenecks
    const hotspotsContainer = $('#hotspots-list');
    if (hotspotsContainer) {
        hotspotsContainer.innerHTML = '';
        if (data.hotspots && data.hotspots.length > 0) {
            data.hotspots.forEach(h => {
                const card = document.createElement('div');
                card.className = 'hotspot-card';
                const alertIcon = h.intensity === 'high' ? '🚨' : '⚠️';
                card.innerHTML = `
                    <span class="hotspot-icon ${h.intensity}">${alertIcon}</span>
                    <div class="hotspot-details">
                        <span class="hotspot-name">${h.name}</span>
                        <span class="hotspot-loc">${h.location}</span>
                    </div>
                `;
                hotspotsContainer.appendChild(card);
            });
        } else {
            hotspotsContainer.innerHTML = `<div class="hotspot-placeholder">No bottleneck hazards found on this path. Clear travel expected.</div>`;
        }
    }

    // 5. Build HourlyTimeline congestion forecast
    const timelineContainer = $('#timeline-chart-grid');
    if (timelineContainer) {
        timelineContainer.innerHTML = '';
        data.hourlyCongestion.forEach(item => {
            const wrapper = document.createElement('div');
            wrapper.className = 'timeline-bar-wrapper';
            wrapper.setAttribute('data-tooltip', `${item.hour}: ${item.percentage}% traffic`);
            
            // Map percentage to traffic level class
            let lvlClass = 'low';
            if (item.percentage > 70) lvlClass = 'high';
            else if (item.percentage > 35) lvlClass = 'med';

            const bar = document.createElement('div');
            bar.className = `timeline-bar ${lvlClass}`;
            bar.style.height = `${item.percentage}%`;

            const labelStr = item.hour.replace(' AM', 'A').replace(' PM', 'P');
            const label = document.createElement('span');
            label.className = 'timeline-label';
            label.textContent = labelStr;

            wrapper.appendChild(bar);
            wrapper.appendChild(label);
            timelineContainer.appendChild(wrapper);
        });
    }
}

function formatDistance(km) {
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(1)} km`;
}

function formatDuration(minutes) {
    if (minutes < 60) return `${Math.round(minutes)} min`;
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function getTrafficLevel(km, min) {
    const speedKmh = (km / min) * 60;
    if (speedKmh >= 60) return { label: 'LOW',    class: 'low'    };
    if (speedKmh >= 35) return { label: 'MEDIUM', class: 'medium' };
    return                     { label: 'HIGH',   class: 'high'   };
}

/* ──────────────────────────────────────────────────────────
   16. CLEAR ROUTE
   ────────────────────────────────────────────────────────── */

clearRouteBtn.addEventListener('click', clearRoute);

function clearRoute() {
    fromInput.value = '';
    toInput.value   = '';
    fromInput._setCoords(null);
    toInput._setCoords(null);

    hide($('#from-suggestions'));
    hide($('#to-suggestions'));
    hide(routeResult);
    hide($('#traffic-analytics'));
    clearMapLayers();

    // Reset live weather telemetry placeholders
    const wIcon = $('#weather-icon');
    const wTemp = $('#weather-temp');
    const wCond = $('#weather-cond');
    const wRain = $('#weather-rain');
    const wImpact = $('#weather-impact');
    if (wIcon) wIcon.textContent = '☀️';
    if (wTemp) wTemp.textContent = '--°C';
    if (wCond) wCond.textContent = 'CLEAR SKIES';
    if (wRain) wRain.textContent = '0.0 mm';
    if (wImpact) {
        wImpact.textContent = '+0% Delay';
        wImpact.classList.remove('delay-low', 'delay-med', 'delay-high');
    }

    if (mapPlaceholder) show(mapPlaceholder);
    if (mapOverlay)     hide(mapOverlay);

    showToast('Route cleared.', 'info', 2500);
}

/**
 * Remove only route polyline and route markers layer.
 * userLocationMarker lives on the map directly and is NOT touched.
 */
function clearMapLayers() {
    if (routeLayer && map) {
        map.removeLayer(routeLayer);
        routeLayer = null;
    }
    if (markersLayer && map) {
        map.removeLayer(markersLayer);
        markersLayer = L.layerGroup().addTo(map);
    }
}

/* ──────────────────────────────────────────────────────────
   17. SWAP LOCATIONS
   ────────────────────────────────────────────────────────── */


swapBtn.addEventListener('click', () => {
    const fromVal    = fromInput.value;
    const toVal      = toInput.value;
    const fromCoords = fromInput._getCoords();
    const toCoords   = toInput._getCoords();

    // Swap text values
    fromInput.value = toVal;
    toInput.value   = fromVal;

    // Swap resolved coordinates
    fromInput._setCoords(toCoords);
    toInput._setCoords(fromCoords);

    showToast('Locations swapped.', 'info', 2000);
});

/* ──────────────────────────────────────────────────────────
   18. AUTOCOMPLETE & LOCAL PRESETS (CHENNAI BIAS)
────────────────────────────────────────────────────────── */

// A comprehensive pre-loaded dataset of 40+ key Chennai localities, neighborhoods, and major streets
const chennaiPresets = [
    { name: 'T. Nagar', lat: 13.0418, lon: 80.2341 },
    { name: 'Anna Nagar', lat: 13.0850, lon: 80.2101 },
    { name: 'Adyar', lat: 13.0063, lon: 80.2574 },
    { name: 'Velachery', lat: 12.9796, lon: 80.2185 },
    { name: 'Mylapore', lat: 13.0330, lon: 80.2676 },
    { name: 'Nungambakkam', lat: 13.0569, lon: 80.2425 },
    { name: 'Guindy', lat: 13.0067, lon: 80.2206 },
    { name: 'Tambaram', lat: 12.9229, lon: 80.1275 },
    { name: 'Chromepet', lat: 12.9616, lon: 80.1444 },
    { name: 'Marina Beach', lat: 13.0500, lon: 80.2824 },
    { name: 'Central Railway Station', lat: 13.0822, lon: 80.2755 },
    { name: 'Egmore', lat: 13.0784, lon: 80.2605 },
    { name: 'Besant Nagar', lat: 13.0003, lon: 80.2667 },
    { name: 'Thiruvanmiyur', lat: 12.9830, lon: 80.2594 },
    { name: 'Saidapet', lat: 13.0210, lon: 80.2230 },
    { name: 'Porur', lat: 13.0382, lon: 80.1565 },
    { name: 'Poonamallee', lat: 13.0473, lon: 80.0945 },
    { name: 'OMR Road', lat: 12.9279, lon: 80.2302 },
    { name: 'ECR Road', lat: 12.9165, lon: 80.2472 },
    { name: 'Mount Road', lat: 13.0612, lon: 80.2564 },
    { name: 'Royapettah', lat: 13.0513, lon: 80.2594 },
    { name: 'Kodambakkam', lat: 13.0483, lon: 80.2214 },
    { name: 'Vadapalani', lat: 13.0498, lon: 80.2088 },
    { name: 'KK Nagar', lat: 13.0410, lon: 80.1961 },
    { name: 'Perambur', lat: 13.1118, lon: 80.2372 },
    { name: 'Koyambedu', lat: 13.0732, lon: 80.1912 },
    { name: 'Royapuram', lat: 13.1137, lon: 80.2949 },
    { name: 'Sowcarpet', lat: 13.0978, lon: 80.2778 },
    { name: 'Triplicane', lat: 13.0587, lon: 80.2755 },
    { name: 'Pallavaram', lat: 12.9675, lon: 80.1539 },
    { name: 'Sholinganallur', lat: 12.9010, lon: 80.2279 },
    { name: 'Medavakkam', lat: 12.9191, lon: 80.1928 },
    { name: 'Madipakkam', lat: 12.9623, lon: 80.1979 },
    { name: 'Keelkattalai', lat: 12.9511, lon: 80.1878 },
    { name: 'Pallikaranai', lat: 12.9351, lon: 80.2138 },
    { name: 'Karapakkam', lat: 12.9174, lon: 80.2279 },
    { name: 'Thoraipakkam', lat: 12.9430, lon: 80.2355 },
    { name: 'Perungudi', lat: 12.9654, lon: 80.2461 },
    { name: 'Taramani', lat: 12.9863, lon: 80.2432 },
    { name: 'Kotturpuram', lat: 13.0203, lon: 80.2407 },
    { name: 'Mylapore High Street', lat: 13.0315, lon: 80.2680 },
    { name: 'Usman Road', lat: 13.0384, lon: 80.2335 },
    { name: 'G N Chetty Road', lat: 13.0436, lon: 80.2402 },
    { name: 'Pondy Bazaar', lat: 13.0416, lon: 80.2337 }
];

/**
 * Setup autocomplete behavior on search input fields
 * @param {string} inputId
 * @param {string} suggListId
 * @param {Function} callback
 */
function setupAutocomplete(inputId, suggListId, callback) {
    const input = document.getElementById(inputId);
    const suggList = document.getElementById(suggListId);
    if (!input || !suggList) return;

    let coords = null;
    input._getCoords = () => coords;
    input._setCoords = (c) => { coords = c; };

    const fetchSuggestions = debounce(async (val) => {
        if (!val) {
            hide(suggList);
            return;
        }

        try {
            // 1. Filter local presets
            const localMatches = chennaiPresets.filter(p => 
                p.name.toLowerCase().includes(val.toLowerCase())
            );

            // 2. Fetch from Nominatim API with Chennai biasing
            const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5&viewbox=80.0,13.3,80.4,12.7&bounded=0`;
            const response = await fetch(url, {
                headers: { 'Accept-Language': 'en', 'User-Agent': 'BeatRoutes/2.0' }
            });
            let apiMatches = [];
            if (response.ok) {
                const data = await response.json();
                apiMatches = data.map(item => ({
                    name: item.display_name.split(',')[0],
                    fullName: item.display_name,
                    lat: parseFloat(item.lat),
                    lon: parseFloat(item.lon)
                }));
            }

            // 3. Merge & Deduplicate
            const combined = [];
            
            // Add local presets first
            localMatches.forEach(lm => {
                combined.push({
                    name: lm.name,
                    fullName: `${lm.name}, Chennai, Tamil Nadu, India`,
                    lat: lm.lat,
                    lon: lm.lon,
                    isLocal: true
                });
            });

            // Add API matches that are not duplicates of local presets
            apiMatches.forEach(am => {
                const isDup = combined.some(item => 
                    item.name.toLowerCase() === am.name.toLowerCase() || 
                    (Math.abs(item.lat - am.lat) < 0.001 && Math.abs(item.lon - am.lon) < 0.001)
                );
                if (!isDup) {
                    combined.push(am);
                }
            });

            if (combined.length === 0) {
                suggList.innerHTML = `<li class="suggestion-item sugg-hint">No locations found</li>`;
                show(suggList);
                return;
            }

            // 4. Render to DOM
            suggList.innerHTML = combined.map(item => {
                const hint = item.isLocal ? 'Chennai Area' : item.fullName.split(',').slice(1, 3).join(', ').trim();
                return `
                    <li class="suggestion-item" role="option" tabindex="0" 
                        data-name="${item.name}" 
                        data-fullname="${item.fullName}" 
                        data-lat="${item.lat}" 
                        data-lon="${item.lon}">
                        <div class="sugg-label">${item.name}</div>
                        <div class="sugg-hint">${hint}</div>
                    </li>
                `;
            }).join('');

            show(suggList);

            // 5. Add Event Listeners to rendered items
            $$('.suggestion-item', suggList).forEach(item => {
                item.addEventListener('click', () => {
                    selectSuggestion(item);
                });
                item.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        selectSuggestion(item);
                    }
                });
            });

        } catch (err) {
            console.error('[BeatRoutes] Autocomplete suggestion fetch error:', err);
        }
    }, 300);

    function selectSuggestion(item) {
        if (!item.dataset.lat) return; // Ignore headers/hints
        const fullName = item.dataset.fullname;
        const lat = parseFloat(item.dataset.lat);
        const lon = parseFloat(item.dataset.lon);

        input.value = fullName;
        coords = { lat, lon, displayName: fullName };
        hide(suggList);
        if (callback) callback(coords);
    }

    input.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        if (val.length < 2) {
            hide(suggList);
            coords = null;
            return;
        }
        fetchSuggestions(val);
    });

    // Close list when clicking outside
    document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !suggList.contains(e.target)) {
            hide(suggList);
        }
    });
}

/* ──────────────────────────────────────────────────────────
   19. SMOOTH SCROLL FOR ANCHOR LINKS
────────────────────────────────────────────────────────── */

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href').slice(1);
        const target   = document.getElementById(targetId);
        if (!target) return;

        e.preventDefault();

        const offset = 52 + 20; // navbar height + extra padding
        const top    = target.getBoundingClientRect().top + window.scrollY - offset;

        window.scrollTo({ top, behavior: 'smooth' });
    });
});





/* ──────────────────────────────────────────────────────────
   22. KEYBOARD NAVIGATION — SUGGESTIONS
   Allow keyboard navigation (Up/Down/Esc) through suggestion
   dropdown items.
────────────────────────────────────────────────────────── */

function addKeyboardNavToInput(inputId, suggListId) {
    const input    = $(`#${inputId}`);
    const suggList = $(`#${suggListId}`);
    if (!input || !suggList) return;

    input.addEventListener('keydown', (e) => {
        const items = $$('.suggestion-item', suggList);
        if (!items.length) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            items[0].focus();
        } else if (e.key === 'Escape') {
            hide(suggList);
        }
    });

    suggList.addEventListener('keydown', (e) => {
        const items   = $$('.suggestion-item', suggList);
        const focused = document.activeElement;
        const idx     = items.indexOf(focused);

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (idx < items.length - 1) items[idx + 1].focus();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (idx > 0) items[idx - 1].focus();
            else input.focus();
        } else if (e.key === 'Escape') {
            hide(suggList);
            input.focus();
        }
    });
}

addKeyboardNavToInput('from-input', 'from-suggestions');
addKeyboardNavToInput('to-input',   'to-suggestions');

/* ──────────────────────────────────────────────────────────
    23. INITIALISE MAP + GEOLOCATION ON PAGE LOAD
    ──────────────────────────────────────────────────────────
    Behaviour:
      1. The map container #map is always visible and active.
      2. initMap() creates the Leaflet instance and tries to
         obtain the user's real-world position via the browser
         Geolocation API — this fires once, on the very first
         page load.
      3. If the user grants permission, the map pans/zooms to
         their current coordinates and a pin marker is placed.
      4. If permission is denied (or unavailable) the map falls
         back to a default view of India.
      5. The user-location pin is re-added every time the route
         display is cleared so it is always visible.           */

// Initialise the map as soon as the DOM is ready
document.addEventListener('DOMContentLoaded', initMap);

/* ── Map resize observer ─────────────────────────────────
   Leaflet needs an explicit resize call if its container
   changes size after the map has been initialised (common
   in grid layouts where height isn't known at DOMContentLoaded). */
const resizeObserver = new ResizeObserver(() => {
    if (!map) return;
    map.invalidateSize({ animate: false });
});
resizeObserver.observe(document.getElementById('map'));

/* ──────────────────────────────────────────────────────────
    24. INITIALISATION COMPLETE
────────────────────────────────────────────────────────── */

console.log('%c⬡ BEAT ROUTES', 'color:#58a6ff;font-size:20px;font-weight:bold;font-family:Calibri,sans-serif;');
console.log('%cSmart Traffic Management System — v2.0 Initialised', 'color:#3fb950;font-size:12px;');
