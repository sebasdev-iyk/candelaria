/* Live Platform Scripts - Chat en vivo (sesión del servicio de autenticación) */

// Variables que se inicializan después de DOMContentLoaded
let chatMessages = null;
let chatInput = null;
let streamId = null; // transmisión que se está viendo
let lastMessageId = 0;
let chatIsAuthenticated = false;

// window.currentUser lo define auth-header.php

const ENVIVOS_API = '/microservisiosPHP/envivos/api/v1';

// La sesión la maneja AuthCore (assets/js/auth-core.js, cargado por auth-header.php)

document.addEventListener('DOMContentLoaded', async () => {
    // Inicializar elementos del DOM
    chatMessages = document.getElementById('chat-messages');
    chatInput = document.getElementById('chat-input');

    await cargarTransmisiones();
    if (streamId) {
        initChat();
        initVideoControls();
    } else {
        checkAuthStatus();
        addSystemMessage('El chat se abre cuando hay una transmisión.');
    }

    /* --- PUNTUAJES INIT --- */
    // Check URL hash for initial view
    const hash = window.location.hash.substring(1);
    if (hash === 'map') {
        switchView('map');
    } else if (hash === 'scores') {
        switchView('scores');
    } else {
        // Default to live view if no hash or 'live'
        switchView('live');
    }

    // Load Real Scores on Init
    await fetchRealScores();
    renderScores('luces');
});

/* --- Transmisiones --- */
const ETIQUETA_ESTADO = { en_vivo: ['LIVE', 'bg-red-600'], programado: ['PROX', 'bg-blue-600'], terminado: ['', ''] };

async function cargarTransmisiones() {
    const cont = document.getElementById('stream-actual');
    let items = [];
    try {
        const r = await fetch(`${ENVIVOS_API}/envivos`);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        items = (await r.json()).items;
    } catch (e) {
        console.error('[Live] Error cargando transmisiones:', e);
    }
    const pedido = parseInt(new URLSearchParams(location.search).get('id'), 10);
    const actual = items.find(s => s.id === pedido) || items[0] || null;
    streamId = actual ? actual.id : null;

    if (!actual) {
        cont.innerHTML = `
            <div class="flex flex-col items-center justify-center h-full text-center py-20">
                <i class="fas fa-broadcast-tower text-6xl text-gray-600 mb-4"></i>
                <h2 class="text-2xl font-bold">No hay transmisiones activas</h2>
                <p class="text-gray-400">Vuelve más tarde para ver el contenido en vivo.</p>
            </div>`;
    } else {
        const enVivo = actual.estado === 'en_vivo';
        cont.innerHTML = `
            <div class="video-player-container">
                ${enVivo ? '<div class="live-badge-overlay animate-pulse"><span class="w-2 h-2 rounded-full bg-white"></span> EN VIVO</div>' : ''}
                <div class="absolute inset-0 bg-black">
                    <iframe class="w-full h-full" src="${actual.embed_url}" style="border:none;overflow:hidden" scrolling="no"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
                </div>
                <div class="viewers-badge" id="viewer-count">
                    <i class="fas fa-user-friends text-candelaria-gold"></i>
                    <span id="count-val">-</span> Viewers
                </div>
            </div>
            <div class="stage-content">
                <div class="stream-info">
                    <div class="flex gap-4">
                        <div class="relative">
                            ${actual.miniatura ? `<img src="${actual.miniatura}" alt="" class="streamer-avatar bg-purple-900 object-cover">` : '<div class="streamer-avatar bg-purple-900"></div>'}
                            <span class="absolute bottom-0 right-0 w-3 h-3 ${enVivo ? 'bg-red-500' : 'bg-gray-500'} border border-black rounded-full"></span>
                        </div>
                        <div>
                            <h1 class="stream-title">${actual.titulo}</h1>
                            <p class="text-purple-300 font-medium">${actual.canal} <i class="fas fa-check-circle text-blue-400 text-xs ml-1"></i></p>
                            <div class="flex gap-2 mt-2">
                                <span class="text-xs bg-purple-900/60 text-purple-200 px-2 py-1 rounded">${actual.categoria}</span>
                                <span class="text-xs bg-purple-900/60 text-purple-200 px-2 py-1 rounded uppercase">${actual.plataforma}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    }

    const otros = items.filter(s => s !== actual);
    document.getElementById('recomendados-seccion').classList.toggle('hidden', otros.length === 0);
    document.getElementById('recomendados').innerHTML = otros.map(s => {
        const [etq, color] = ETIQUETA_ESTADO[s.estado];
        const img = s.miniatura ? `<img src="${s.miniatura}" alt="" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">` : '';
        return `
            <a href="index.php?id=${s.id}" class="block">
                <div class="channel-card group">
                    <div class="card-thumb">${img}${etq ? `<span class="card-live-badge ${color}">${etq}</span>` : ''}</div>
                    <div class="card-info">
                        <div class="w-8 h-8 rounded-full bg-blue-500 overflow-hidden">${img}</div>
                        <div class="card-details">
                            <h4 class="truncate w-32">${s.canal}</h4>
                            <p class="truncate w-32 text-xs">${s.titulo}</p>
                        </div>
                    </div>
                </div>
            </a>`;
    }).join('');
}

// Estado de sesión (AuthCore consulta al servicio una vez por página)
async function checkAuthStatus() {
    const user = typeof AuthCore !== 'undefined' ? (await AuthCore.ready, AuthCore.user) : null;
    chatIsAuthenticated = !!user;
    if (user) {
        window.currentUser = { ...user, nombre: user.name };
    }
    updateChatInputState(chatIsAuthenticated);
}

// Update chat input based on auth state
function updateChatInputState(loggedIn) {
    const conSesion = loggedIn && !!window.currentUser && !!streamId;
    document.getElementById('chat-con-sesion')?.classList.toggle('hidden', !conSesion);
    document.getElementById('login-prompt')?.classList.toggle('hidden', loggedIn || !streamId);
    if (conSesion) {
        const nombre = window.currentUser.nombre || window.currentUser.name || 'Usuario';
        chatInput.placeholder = `Chatear como ${nombre}...`;
    }
}

function initChat() {
    checkAuthStatus();

    // Load initial messages
    loadMessages();

    // Poll for new messages every 2 seconds
    setInterval(() => {
        pollNewMessages();
    }, 2000);

    chatInput.addEventListener('input', (e) => updateCharCounter(e.target.value.length));

    // Handle user input
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && chatInput.value.trim() !== '') {
            handleSendMessage();
        }
    });

    // If not logged in, clicking input opens auth modal
    chatInput.addEventListener('focus', () => {
        checkAuthStatus(); // Recheck in case user logged in

        if (!chatIsAuthenticated) {
            chatInput.blur();
            // Try to open auth modal
            if (typeof toggleAuthDropdown === 'function') {
                toggleAuthDropdown();
            }
        }
    });

    // Inicio o cierre de sesión en esta página
    window.addEventListener('auth-change', checkAuthStatus);

}

// Load initial messages
async function loadMessages() {
    console.log('[Chat] loadMessages() llamado, streamId:', streamId);
    try {
        const response = await fetch(`${ENVIVOS_API}/envivos/${streamId}/chat`);
        const data = await response.json();

        if (data.success && data.items) {
            chatMessages.innerHTML = '';
            data.items.forEach(msg => {
                addMessageToChat(msg);
                if (msg.id > lastMessageId) lastMessageId = msg.id;
            });
            scrollToBottom();
        }
    } catch (error) {
        console.error('Error loading messages:', error);
        // Show fallback messages on error
        addSystemMessage('Conectando al chat...');
    }
}

// Poll for new messages
async function pollNewMessages() {
    try {
        const response = await fetch(`${ENVIVOS_API}/envivos/${streamId}/chat?desde=${lastMessageId}`);
        const data = await response.json();

        if (data.success && data.items && data.items.length > 0) {
            data.items.forEach(msg => {
                addMessageToChat(msg);
                if (msg.id > lastMessageId) lastMessageId = msg.id;
            });
            scrollToBottom();
        }
    } catch (error) {
        console.error('Error polling messages:', error);
    }
}

// Send message
async function handleSendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    console.log('[Chat] Enviando mensaje:', text);

    // Re-check auth
    await checkAuthStatus();

    if (!chatIsAuthenticated) {
        console.log('[Chat] No autenticado, abriendo modal');
        if (typeof toggleAuthDropdown === 'function') {
            toggleAuthDropdown();
        }
        return;
    }

    try {
        const response = await fetch(`${ENVIVOS_API}/envivos/${streamId}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin', // la cookie de sesión va sola
            body: JSON.stringify({ mensaje: text })
        });

        const data = await response.json();

        if (data.success && data.item) {
            // Aparece de inmediato; el sondeo no lo repite porque lastMessageId avanza
            if (data.item.id > lastMessageId) {
                addMessageToChat(data.item, true);
                lastMessageId = data.item.id;
            }
            chatInput.value = '';
            updateCharCounter(0);
            scrollToBottom();
        } else {
            if (data.error) {
                alert(data.error);
            }
            // Sesión vencida: volver a consultar
            if (response.status === 401 && typeof AuthCore !== 'undefined') {
                await AuthCore.refresh();
                checkAuthStatus();
            }
        }
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Error al enviar mensaje. Intenta de nuevo.');
    }
}

// Add message to chat display
function addMessageToChat(msg, isOwn = false) {
    const msgElement = document.createElement('div');
    msgElement.className = 'chat-message';
    msgElement.dataset.id = msg.id;

    if (isOwn || (window.currentUser && msg.user_id === window.currentUser.id)) {
        msgElement.style.background = 'rgba(251, 191, 36, 0.1)';
        msgElement.style.padding = '4px 8px';
        msgElement.style.borderRadius = '4px';
        msgElement.style.borderLeft = '2px solid #fbbf24';
    }

    // nombre y mensaje llegan ya escapados desde la API
    const userColor = msg.color || '#fbbf24';
    msgElement.innerHTML = `<span class="chat-user" style="color:${userColor}">${msg.nombre}:</span> ${msg.mensaje}`;

    chatMessages.appendChild(msgElement);
}

// Add system message
function addSystemMessage(text) {
    const msgElement = document.createElement('div');
    msgElement.className = 'chat-message';
    msgElement.style.color = '#94a3b8';
    msgElement.style.fontStyle = 'italic';
    msgElement.innerHTML = `<i class="fas fa-info-circle"></i> ${text}`;
    chatMessages.appendChild(msgElement);
}

// Update character counter
function updateCharCounter(length) {
    const counter = document.getElementById('char-counter');
    if (counter) {
        counter.textContent = `${length}/200`;
        if (length > 180) {
            counter.style.color = '#ef4444';
        } else {
            counter.style.color = '#6b7280';
        }
    }
}


function scrollToBottom() {
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

/* --- Real Viewer Counter with Heartbeat --- */
function initVideoControls() {
    const viewerCount = document.getElementById('count-val');
    if (!viewerCount) return;

    // Send heartbeat immediately and every 10 seconds
    sendHeartbeat();
    setInterval(sendHeartbeat, 10000);

    // Update viewer count display
    async function sendHeartbeat() {
        try {
            const response = await fetch(`${ENVIVOS_API}/envivos/${streamId}/latido`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: '{}'
            });
            const data = await response.json();

            if (data.success && typeof data.espectadores === 'number') {
                viewerCount.textContent = data.espectadores.toLocaleString();
            }
        } catch (error) {
            console.error('[Viewers] Error en heartbeat:', error);
        }
    }
}

/* --- Follow Button --- */
function toggleFollow(btn) {
    btn.classList.toggle('following');
    const isFollowing = btn.classList.contains('following');

    if (isFollowing) {
        btn.innerHTML = '<i class="fas fa-heart text-red-500"></i> Siguiendo';
        btn.classList.remove('bg-purple-600', 'hover:bg-purple-700');
        btn.classList.add('bg-gray-700', 'hover:bg-gray-600');
    } else {
        btn.innerHTML = '<i class="far fa-heart"></i> Seguir';
        btn.classList.remove('bg-gray-700', 'hover:bg-gray-600');
        btn.classList.add('bg-purple-600', 'hover:bg-purple-700');
    }
}

/* --- Tabs & Rankings Logic --- */
let REAL_SCORES = [];
let currentDateFilter = 'all'; // 'all', '2026-01-31', '2026-02-01'
let currentDateFilterLuces = 'all'; // 'all', '2026-02-08', '2026-02-09', '2026-02-10'
let currentOrderBy = 'score'; // 'score' or 'orden_concurso'
let currentScoreType = 'luces';
let currentSearchQuery = ''; // Search filter

// DEPURACIÓN PROFUNDA
function debugScores(msg, data = null) {
    if (data) {
        console.log(`%c[SCORES DEBUG] ${msg}`, 'background: #0ea5e9; color: black; font-weight: bold;', data);
    } else {
        console.log(`%c[SCORES DEBUG] ${msg}`, 'background: #0ea5e9; color: black; font-weight: bold;');
    }
}

async function fetchRealScores() {
    debugScores('Fetching real scores from API...');
    try {
        // Try requesting the public API (which should return all dances with scores)
        const response = await fetch('/microservisiosPHP/danzas/api/v1/danzas');

        debugScores('API Response Status', response.status);

        if (!response.ok) throw new Error("Network response was not ok");

        const json = await response.json();
        const data = json.items || [];

        debugScores('Raw Data Loaded', data.length + ' items');

        // Transform to our format - include dia_concurso, dia_veneracion, orden_concurso, orden_veneracion for filtering/sorting
        REAL_SCORES = data.map(d => ({
            name: d.conjunto,
            category: d.categoria,
            estadio: parseFloat(d.puntaje_estadio || 0),
            parada: parseFloat(d.puntaje_parada || 0),
            final: (parseFloat(d.puntaje_estadio || 0) + parseFloat(d.puntaje_parada || 0)),
            dia_concurso: d.dia_concurso || null,  // e.g. '2026-01-31' or '2026-02-08'
            dia_veneracion: d.dia_veneracion || null,  // e.g. '2026-02-09' or '2026-02-10'
            orden_concurso: parseInt(d.orden_concurso) || 0,
            orden_veneracion: parseInt(d.orden_veneracion) || 0
        }));

        debugScores('Processed Scores', REAL_SCORES);

    } catch (e) {
        console.error("Error fetching scores", e);
        debugScores('ERROR fetching scores', e.message);
    }
}

function switchView(viewName) {
    const liveView = document.getElementById('view-live');
    const scoresView = document.getElementById('view-scores');
    const mapView = document.getElementById('view-map');

    const tabLive = document.getElementById('tab-live');
    const tabScores = document.getElementById('tab-scores');
    const tabMap = document.getElementById('tab-map');

    const chatSidebar = document.getElementById('chat-sidebar');

    // Reset all
    liveView.classList.add('hidden');
    scoresView.classList.add('hidden');
    mapView.classList.add('hidden');

    tabLive.classList.remove('active');
    tabScores.classList.remove('active');
    tabMap.classList.remove('active');

    if (viewName === 'live') {
        liveView.classList.remove('hidden');
        tabLive.classList.add('active');
        if (chatSidebar) chatSidebar.style.display = 'flex'; // Show chat
    } else {
        if (chatSidebar) chatSidebar.style.display = 'none'; // Hide chat for other views

        if (viewName === 'scores') {
            scoresView.classList.remove('hidden');
            tabScores.classList.add('active');
            // Refresh scores
            const type = document.getElementById('btn-autoctonos').classList.contains('bg-purple-600') ? 'autoctonos' : 'luces';
            renderScores(type);
        } else if (viewName === 'map') {
            mapView.classList.remove('hidden');
            tabMap.classList.add('active');
            // Initialize map if needed
            setTimeout(initMapLive, 200);
        }
    }
}

/* --- Real-Time Map Logic --- */
let map;
let routeLine = null;
let routePoints = [];
let dansas = [];
let totalRouteLength = 0;
let updateInterval;
let danceMarkers = {};
let mapInitialized = false;

const MAP_API_BASE = '/microservisiosPHP/mapa/api/v1';

async function initMapLive() {
    if (mapInitialized) {
        map.invalidateSize(); // Fix leafet render issues when showing from hidden
        return;
    }

    const mapElement = document.getElementById('map-live-container');
    if (!mapElement) return;

    map = L.map('map-live-container').setView([-15.8407, -70.0214], 14); // Puno

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Load Data
    await loadRoute();
    await loadDances();

    // Start Polling
    if (updateInterval) clearInterval(updateInterval);
    updateInterval = setInterval(updateDancesState, 2000);

    mapInitialized = true;
}

async function loadRoute() {
    try {
        const response = await fetch(`${MAP_API_BASE}/ruta`);
        if (response.ok) {
            routePoints = (await response.json()).puntos;
            drawRoute();
        }
    } catch (error) {
        console.error('Error loading route:', error);
    }
}

function drawRoute() {
    if (!map) return;
    if (routeLine) map.removeLayer(routeLine);

    if (routePoints && routePoints.length >= 2) {
        const latlngs = routePoints.map(p => [p.lat, p.lng]);
        routeLine = L.polyline(latlngs, {
            color: '#4CAF50',
            weight: 6,
            opacity: 0.7,
            smoothFactor: 1,
            lineCap: 'round',
            lineJoin: 'round',
            dashArray: '10, 10'
        }).addTo(map);

        map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
    }
}

async function loadDances() {
    await updateDancesState();
}

// Solo llegan los conjuntos que están en el recorrido ahora
async function updateDancesState() {
    try {
        const response = await fetch(`${MAP_API_BASE}/recorrido`);
        if (response.ok) {
            dansas = (await response.json()).items;
            updateMapMarkers();
        }
    } catch (error) {
        console.error('Error updating dances:', error);
    }
}

function updateMapMarkers() {
    if (!map) return;

    Object.keys(danceMarkers).forEach(markerId => {
        const stillExists = dansas.some(danza => String(danza.id) === markerId);
        if (!stillExists) {
            if (map.hasLayer(danceMarkers[markerId])) map.removeLayer(danceMarkers[markerId]);
            delete danceMarkers[markerId];
        }
    });

    dansas.forEach(danza => {
        const shouldShowMarker = danza.started && !danza.finished;

        if (danceMarkers[danza.id]) {
            if (shouldShowMarker) {
                const newLatLng = [danza.lat, danza.lng];
                danceMarkers[danza.id].setLatLng(newLatLng);
                danceMarkers[danza.id].setPopupContent(createPopupContent(danza));
                if (!map.hasLayer(danceMarkers[danza.id])) danceMarkers[danza.id].addTo(map);
            } else {
                if (map.hasLayer(danceMarkers[danza.id])) map.removeLayer(danceMarkers[danza.id]);
            }
        } else if (shouldShowMarker) {
            let iconHtml;
            const shortName = danza.name.length > 20 ? danza.name.substring(0, 18) + '...' : danza.name;

            // Use photo if available, otherwise fallback to emoji
            if (danza.foto && danza.foto.trim() !== '') {
                iconHtml = `
                    <div style="display: flex; flex-direction: column; align-items: center;">
                        <div style="background: rgba(76, 29, 149, 0.9); color: white; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; margin-bottom: 2px; white-space: nowrap; max-width: 120px; overflow: hidden; text-overflow: ellipsis;">${shortName}</div>
                        <div style="width: 44px; height: 44px; border-radius: 50%; border: 3px solid ${danza.color}; background-image: url('${danza.foto}'); background-size: cover; background-position: center; box-shadow: 0 2px 8px rgba(0,0,0,0.4);"></div>
                    </div>
                `;
            } else {
                // Fallback to emoji with name
                iconHtml = `
                    <div style="display: flex; flex-direction: column; align-items: center;">
                        <div style="background: rgba(76, 29, 149, 0.9); color: white; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; margin-bottom: 2px; white-space: nowrap; max-width: 120px; overflow: hidden; text-overflow: ellipsis;">${shortName}</div>
                        <div style="font-size: 28px; color: ${danza.color}; text-shadow: 1px 1px 3px rgba(0,0,0,0.7);">${danza.icon || '💃'}</div>
                    </div>
                `;
            }

            const icon = L.divIcon({
                html: iconHtml,
                className: 'custom-dance-icon',
                iconSize: [60, 70],
                iconAnchor: [30, 60]
            });

            const marker = L.marker([danza.lat, danza.lng], { icon: icon }).addTo(map);
            marker.bindPopup(createPopupContent(danza));
            marker.on('click', function () { map.setView([danza.lat, danza.lng], map.getZoom()); });
            danceMarkers[danza.id] = marker;
        }
    });
}

function createPopupContent(danza) {
    const photoHtml = danza.foto && danza.foto.trim() !== ''
        ? `<img src="${danza.foto}" alt="${danza.name}" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; margin: 0 auto 10px; display: block; border: 2px solid ${danza.color};">`
        : '';

    return `
        <div style="text-align: center; color: #333; min-width: 150px;">
            ${photoHtml}
            <h3 style="color: ${danza.color}; margin-bottom: 5px; font-weight: bold;">${danza.name}</h3>
            <p><strong>Tipo:</strong> ${danza.type}</p>
            <p><strong>Progreso:</strong> ${danza.progress.toFixed(1)}%</p>
            <p><strong>Distancia:</strong> ${danza.distance_traveled.toFixed(2)} km</p>
        </div>
    `;
}

function switchScoreType(type) {
    currentScoreType = type;
    const btnAuto = document.getElementById('btn-autoctonos');
    const btnLuces = document.getElementById('btn-luces');
    const filterBar = document.getElementById('filter-bar-autoctonos');

    const activeClass = ['bg-purple-600', 'text-white', 'shadow-lg'];
    // Classes for inactive state: transparent bg, lighter text
    const inactiveClass = ['text-gray-300', 'hover:text-white', 'bg-transparent', 'shadow-none'];

    // Helper to switch classes
    const setBtnState = (btn, isActive) => {
        // First remove everything to be safe
        btn.classList.remove('bg-purple-600', 'text-white', 'shadow-lg', 'text-gray-300', 'hover:text-white', 'bg-transparent', 'shadow-none');

        if (isActive) {
            btn.classList.add('bg-purple-600', 'text-white', 'shadow-lg');
        } else {
            btn.classList.add('text-gray-300', 'hover:text-white', 'bg-transparent', 'shadow-none');
        }
    };

    if (type === 'autoctonos') {
        setBtnState(btnAuto, true);
        setBtnState(btnLuces, false);
        // Show filter bar for autoctonos
        if (filterBar) filterBar.style.display = 'flex';
        // Hide luces filter bar
        const filterBarLuces = document.getElementById('filter-bar-luces');
        if (filterBarLuces) filterBarLuces.style.display = 'none';
    } else {
        setBtnState(btnAuto, false);
        setBtnState(btnLuces, true);
        // Hide autoctonos filter bar
        if (filterBar) filterBar.style.display = 'none';
        // Show luces filter bar
        const filterBarLuces = document.getElementById('filter-bar-luces');
        if (filterBarLuces) filterBarLuces.style.display = 'flex';
    }

    renderScores(type);
}

// Filter by date function
window.filterByDate = function (dateValue) {
    currentDateFilter = dateValue;

    // Update button styles
    const btnAll = document.getElementById('btn-date-all');
    const btnDay1 = document.getElementById('btn-date-day1');
    const btnDay2 = document.getElementById('btn-date-day2');

    const resetBtn = (btn) => {
        btn.classList.remove('bg-purple-600', 'text-white');
        btn.classList.add('bg-gray-700', 'text-gray-300');
    };
    const activateBtn = (btn) => {
        btn.classList.remove('bg-gray-700', 'text-gray-300');
        btn.classList.add('bg-purple-600', 'text-white');
    };

    resetBtn(btnAll);
    resetBtn(btnDay1);
    resetBtn(btnDay2);

    if (dateValue === 'all') activateBtn(btnAll);
    else if (dateValue === '2026-01-31') activateBtn(btnDay1);
    else if (dateValue === '2026-02-01') activateBtn(btnDay2);

    renderScores(currentScoreType);
}

// Filter by date function for Traje de Luces
window.filterByDateLuces = function (dateValue) {
    currentDateFilterLuces = dateValue;

    // Update button styles
    const btnAll = document.getElementById('btn-date-luces-all');
    const btnDay8 = document.getElementById('btn-date-luces-day8');
    const btnDay9 = document.getElementById('btn-date-luces-day9');
    const btnDay10 = document.getElementById('btn-date-luces-day10');

    const resetBtn = (btn) => {
        if (!btn) return;
        btn.classList.remove('bg-purple-600', 'text-white');
        btn.classList.add('bg-gray-700', 'text-gray-300');
    };
    const activateBtn = (btn) => {
        if (!btn) return;
        btn.classList.remove('bg-gray-700', 'text-gray-300');
        btn.classList.add('bg-purple-600', 'text-white');
    };

    resetBtn(btnAll);
    resetBtn(btnDay8);
    resetBtn(btnDay9);
    resetBtn(btnDay10);

    if (dateValue === 'all') activateBtn(btnAll);
    else if (dateValue === '2026-02-08') activateBtn(btnDay8);
    else if (dateValue === '2026-02-09') activateBtn(btnDay9);
    else if (dateValue === '2026-02-10') activateBtn(btnDay10);

    renderScores(currentScoreType);
}

// Toggle order by function
window.toggleOrderBy = function () {
    const orderLabel = document.getElementById('order-label');
    const orderLabelLuces = document.getElementById('order-label-luces');
    const orderBtn = document.getElementById('btn-order-toggle');
    const orderBtnLuces = document.getElementById('btn-order-toggle-luces');

    if (currentOrderBy === 'score') {
        currentOrderBy = 'orden_concurso';
        if (orderLabel) orderLabel.textContent = 'Por Orden';
        if (orderLabelLuces) orderLabelLuces.textContent = 'Por Orden';
        if (orderBtn) orderBtn.querySelector('i').className = 'fas fa-sort-numeric-down';
        if (orderBtnLuces) orderBtnLuces.querySelector('i').className = 'fas fa-sort-numeric-down';
    } else {
        currentOrderBy = 'score';
        if (orderLabel) orderLabel.textContent = 'Por Puntaje';
        if (orderLabelLuces) orderLabelLuces.textContent = 'Por Puntaje';
        if (orderBtn) orderBtn.querySelector('i').className = 'fas fa-sort-amount-down';
        if (orderBtnLuces) orderBtnLuces.querySelector('i').className = 'fas fa-sort-amount-down';
    }

    renderScores(currentScoreType);
}

window.refreshScores = async function () {
    const btn = document.getElementById('btn-refresh');
    const icon = btn.querySelector('i');

    // Animate
    icon.classList.add('fa-spin');
    btn.classList.add('text-candelaria-gold');

    debugScores('Manual Refresh Triggered');

    try {
        await fetchRealScores();

        // Re-render current view
        renderScores(currentScoreType);

        debugScores('Manual Refresh Complete');
    } catch (e) {
        console.error(e);
    } finally {
        // Stop animate
        setTimeout(() => {
            icon.classList.remove('fa-spin');
            btn.classList.remove('text-candelaria-gold');
        }, 500);
    }
}

function renderScores(type) {
    const listContainer = document.getElementById('scores-list');
    if (!listContainer) return;

    listContainer.innerHTML = '';

    debugScores(`Rendering scores for type: ${type}, dateFilter: ${currentDateFilter}, orderBy: ${currentOrderBy}`);

    // Use REAL_SCORES
    let scores = [];

    // Filter by type
    if (REAL_SCORES.length > 0) {
        if (type === 'autoctonos') {
            scores = REAL_SCORES.filter(s => (s.category || '').includes('Autoctonos'));
        } else {
            // Loose match for Luces
            scores = REAL_SCORES.filter(s => (s.category || '').includes('Luces'));
        }

        // FILTER: By date if autoctonos and date filter is set
        if (type === 'autoctonos' && currentDateFilter !== 'all') {
            scores = scores.filter(s => s.dia_concurso === currentDateFilter);
            debugScores('Filtered by date', { dateFilter: currentDateFilter, count: scores.length });
        }

        // FILTER: By date if luces and date filter is set
        if (type === 'luces' && currentDateFilterLuces !== 'all') {
            if (currentDateFilterLuces === '2026-02-08') {
                // Feb 8 uses dia_concurso
                scores = scores.filter(s => s.dia_concurso === currentDateFilterLuces);
            } else {
                // Feb 9 and 10 use dia_veneracion
                scores = scores.filter(s => s.dia_veneracion === currentDateFilterLuces);
            }
            debugScores('Filtered by date luces', { dateFilter: currentDateFilterLuces, count: scores.length });
        }

        // FILTER: Show only dances with scores UNLESS a specific date is selected
        // When a specific date is selected, show all dances (even without scores yet)
        const dateFilterActive = (type === 'autoctonos' && currentDateFilter !== 'all') ||
            (type === 'luces' && currentDateFilterLuces !== 'all');

        if (currentOrderBy === 'score' && !dateFilterActive) {
            scores = scores.filter(s => s.final > 0);
        }
        debugScores('After score filter', scores.length);

    } else {
        debugScores('No Real Scores available');
    }

    // Sort based on order mode and category/date
    if (type === 'luces' && currentDateFilterLuces !== 'all') {
        // Special ordering for Traje de Luces by date
        if (currentDateFilterLuces === '2026-02-08') {
            // Feb 8: order by puntaje (desc) then by orden_concurso (asc)
            if (currentOrderBy === 'orden_concurso') {
                scores.sort((a, b) => a.orden_concurso - b.orden_concurso);
            } else {
                scores.sort((a, b) => {
                    if (b.final !== a.final) return b.final - a.final;
                    return a.orden_concurso - b.orden_concurso;
                });
            }
        } else {
            // Feb 9 and 10: order by puntaje (desc) then by orden_veneracion (asc)
            if (currentOrderBy === 'orden_concurso') {
                // When ordering by 'orden', use orden_veneracion for Feb 9/10
                scores.sort((a, b) => a.orden_veneracion - b.orden_veneracion);
            } else {
                scores.sort((a, b) => {
                    if (b.final !== a.final) return b.final - a.final;
                    return a.orden_veneracion - b.orden_veneracion;
                });
            }
        }
    } else if (currentOrderBy === 'orden_concurso') {
        scores.sort((a, b) => a.orden_concurso - b.orden_concurso);
    } else {
        // Sort by final score desc
        scores.sort((a, b) => b.final - a.final);
    }

    // FILTER: By search query
    if (currentSearchQuery && currentSearchQuery.trim() !== '') {
        const query = currentSearchQuery.toLowerCase().trim();
        scores = scores.filter(s => (s.name || '').toLowerCase().includes(query));
        debugScores('Filtered by search', { query, count: scores.length });
    }

    debugScores(`Filtered items: ${scores.length}`);

    if (scores.length === 0) {
        const message = currentSearchQuery
            ? `No se encontraron resultados para "${currentSearchQuery}"`
            : 'No hay puntajes registrados para esta categoría.';
        listContainer.innerHTML = `
            <div class="p-8 text-center text-gray-400">
                <i class="fas fa-info-circle text-2xl mb-2"></i>
                <p>${message}</p>
            </div>
         `;
        return;
    }

    scores.forEach((item, index) => {
        const rank = index + 1;
        let rankColor = 'text-gray-400';
        let rowBg = 'hover:bg-gray-700/50';

        // Only highlight ranks if sorting by score
        if (currentOrderBy === 'score') {
            if (rank === 1) { rankColor = 'text-yellow-400'; rowBg = 'bg-yellow-900/10 hover:bg-yellow-900/20'; }
            if (rank === 2) { rankColor = 'text-gray-300'; }
            if (rank === 3) { rankColor = 'text-amber-600'; }
        }

        // Show order number or rank based on mode
        const displayNumber = currentOrderBy === 'orden_concurso' ? item.orden_concurso : rank;

        // Create unique ID for this row
        const rowId = `score-row-${index}`;
        const nameId = `score-name-${index}`;

        const html = `
            <div id="${rowId}" class="score-row grid grid-cols-12 p-3 md:p-5 items-center transition-colors cursor-pointer ${rowBg}" onclick="toggleScoreName('${nameId}')">
                <div class="col-span-4 md:col-span-5 flex items-center gap-2 md:gap-4 pl-1 md:pl-4 min-w-0">
                    <span class="text-lg md:text-2xl font-bold font-heading w-6 md:w-8 flex-shrink-0 ${rankColor}">#${displayNumber}</span>
                    <div class="min-w-0 flex-1">
                        <span id="${nameId}" class="font-medium text-gray-100 text-xs md:text-base score-name-truncate" title="${item.name}">${item.name}</span>
                    </div>
                </div>
                <div class="col-span-2 text-center text-gray-400 font-mono text-xs md:text-sm bg-black/20 py-1 rounded mx-1">
                    ${item.parada.toFixed(2)}
                </div>
                <div class="col-span-2 text-center text-gray-400 font-mono text-xs md:text-sm bg-black/20 py-1 rounded mx-1">
                    ${item.estadio.toFixed(2)}
                </div>
                <div class="col-span-4 md:col-span-3 text-center">
                    <span class="text-sm md:text-xl font-bold text-candelaria-gold bg-yellow-400/10 px-2 md:px-3 py-1 rounded-lg border border-yellow-400/20">
                        ${item.final.toFixed(2)}
                    </span>
                </div>
            </div>
        `;
        listContainer.insertAdjacentHTML('beforeend', html);
    });
}

// Escape HTML for safety
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Toggle score name expansion
window.toggleScoreName = function (nameId) {
    const nameEl = document.getElementById(nameId);
    if (!nameEl) return;

    if (nameEl.classList.contains('score-name-truncate')) {
        nameEl.classList.remove('score-name-truncate');
        nameEl.classList.add('score-name-expanded');
    } else {
        nameEl.classList.remove('score-name-expanded');
        nameEl.classList.add('score-name-truncate');
    }
}

// Search scores function
window.searchScores = function (query) {
    currentSearchQuery = query;
    renderScores(currentScoreType);
}
