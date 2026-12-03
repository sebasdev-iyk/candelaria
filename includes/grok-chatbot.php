<!-- Grok Chatbot Widget -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
<div id="candelaria-bot-widget" class="candelaria-bot-widget">
    <!-- Header -->
    <div class="chat-header">
        <div class="header-content">
            <div class="bot-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="bot-info">
                <h1>Asistente Candelaria</h1>
                <p class="status"><span class="status-dot"></span> En línea</p>
            </div>
        </div>
        <button class="close-btn" onclick="toggleChatbot()" title="Minimizar">
            <i class="fas fa-chevron-down"></i>
        </button>
    </div>

    <!-- Messages Area -->
    <div class="chat-messages" id="chatMessages">
        <div class="message bot-message">
            <div class="message-avatar"><i class="fas fa-robot"></i></div>
            <div class="message-content">
                <div class="message-bubble">
                    <p>¡Hola! 👋 Soy el asistente de la Festividad de la Virgen de la Candelaria.</p>
                    <p>Pregúntame por:</p>
                    <ul>
                        <li>🎭 <strong>Danzas</strong> - conjuntos, categorías, días y horarios del concurso</li>
                        <li>🏨 <strong>Hospedajes</strong> - hoteles y precios</li>
                        <li>🍽️ <strong>Comida</strong> - restaurantes</li>
                        <li>🚌 <strong>Transporte</strong> - empresas, rutas y precios</li>
                        <li>🛍️ <strong>Tienda</strong> - productos y precios</li>
                    </ul>
                    <p>¿Qué te gustaría saber?</p>
                </div>
                <span class="message-time">Ahora</span>
            </div>
        </div>
    </div>

    <!-- Typing Indicator -->
    <div class="typing-indicator" id="typingIndicator" style="display: none;">
        <div class="message-avatar"><i class="fas fa-robot"></i></div>
        <div class="typing-dots"><span></span><span></span><span></span></div>
    </div>

    <!-- Input Area -->
    <div class="chat-input">
        <form id="chatForm" onsubmit="sendMessage(event)">
            <div class="input-wrapper">
                <textarea id="messageInput" placeholder="Escribe tu pregunta aquí..." rows="1" maxlength="500"
                    required></textarea>
                <button type="submit" class="send-btn" id="sendBtn"><i class="fas fa-paper-plane"></i></button>
            </div>
        </form>
    </div>

    <!-- Video Avatar (Canvas for Transparency) -->
    <div class="video-avatar-container">
        <canvas id="video-canvas" width="250" height="300"></canvas>
        <video id="source-video" src="<?= $basePath ?>chatbot/assets/chatbotggs.webm" loop muted playsinline
            crossorigin="anonymous" style="display: none;"></video>
    </div>
</div>

<!-- Chatbot Floating Button -->
<button id="candelariaTriggerBtn" class="candelaria-bot-trigger" title="Asistente Virtual">
    <!-- Canvas para el video preview en el botón -->
    <canvas id="trigger-video-canvas" width="100" height="100"></canvas>
</button>

<!-- Thought Bubbles Container -->
<div class="thought-bubble-container"></div>

<!-- Chatbot Styles & Script -->
<link rel="stylesheet" href="<?= $basePath ?>chatbot/style.css?v=<?= time() ?>">
<script>
    // Define Global Base Path for JS
    window.CANDELARIA_BASE_PATH = "<?= $basePath ?>";
</script>
<script src="<?= $basePath ?>chatbot/script.js?v=<?= time() ?>"></script>