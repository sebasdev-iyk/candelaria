<?php // Tienda: los productos llegan de /microservisiosPHP/tienda/api/v1/productos ?>
<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tienda Oficial | Candelaria 2026</title>
    <link rel="stylesheet" href="../styles.css"> <!-- Base styles -->
    <link href="https://cdn.jsdelivr.net/npm/lucide-static@0.321.0/font/lucide.min.css" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        /* Estilos específicos Tienda (Temu-style) */
        .product-card {
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .product-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 24px -10px rgba(0, 0, 0, 0.2);
        }

        .discount-badge {
            background: linear-gradient(135deg, #FF6B00 0%, #FF9000 100%);
        }
    </style>
</head>

<body class="bg-gray-50 text-gray-900 overflow-y-auto h-screen">

    <?php
    // Use standard-header.php which exists, fixing the missing navbar.php issue
    $headerDepth = 1;
    $activePage = 'servicios'; // Active tab for header
    include_once '../includes/standard-header.php';
    ?>

    <!-- Hero Banner removed by user request -->

    <!-- Search Bar (Sticky) - Added to match Servicios page -->
    <div class="bg-white border-b border-gray-200 shadow-sm sticky top-[80px] md:top-[100px] z-30 mb-6">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div class="relative flex-grow group">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i data-lucide="search"
                        class="w-5 h-5 text-gray-400 group-focus-within:text-candelaria-purple transition-colors"></i>
                </div>
                <input type="text" id="store-search"
                    class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg leading-5 bg-gray-50 placeholder-gray-500 text-gray-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-candelaria-purple focus:border-candelaria-purple sm:text-sm transition-all shadow-sm"
                    placeholder="Buscar productos en la tienda...">
            </div>
        </div>
    </div>

    <div class="max-w-7xl mx-auto px-4">
        <!-- Navigation Tabs (Mirrors Services Page) -->
        <nav class="flex space-x-1 border-b border-gray-200 mb-6 overflow-x-auto pb-1 scrollbar-hide" aria-label="Tabs">
            <a href="../servicios/index.php?tab=hospedajes"
                class="tab-btn whitespace-nowrap py-3 px-6 border-b-2 border-transparent font-medium text-sm flex items-center gap-2 text-gray-500 hover:text-candelaria-purple hover:border-gray-300 transition-colors">
                <i data-lucide="bed-double" class="w-4 h-4"></i> Hospedajes
            </a>
            <a href="../servicios/index.php?tab=restaurantes"
                class="tab-btn whitespace-nowrap py-3 px-6 border-b-2 border-transparent font-medium text-sm flex items-center gap-2 text-gray-500 hover:text-candelaria-purple hover:border-gray-300 transition-colors">
                <i data-lucide="utensils" class="w-4 h-4"></i> Gastronomía
            </a>
            <a href="../servicios/index.php?tab=transporte"
                class="tab-btn whitespace-nowrap py-3 px-6 border-b-2 border-transparent font-medium text-sm flex items-center gap-2 text-gray-500 hover:text-candelaria-purple hover:border-gray-300 transition-colors">
                <i data-lucide="car" class="w-4 h-4"></i> Transporte
            </a>
            <a href="../servicios/index.php?tab=info"
                class="tab-btn whitespace-nowrap py-3 px-6 border-b-2 border-transparent font-medium text-sm flex items-center gap-2 text-gray-500 hover:text-candelaria-purple hover:border-gray-300 transition-colors">
                <i data-lucide="info" class="w-4 h-4"></i> Turismo
            </a>
            <button
                class="tab-btn whitespace-nowrap py-3 px-6 border-b-2 border-candelaria-purple font-medium text-sm flex items-center gap-2 text-gray-900 bg-purple-50 rounded-t-lg">
                <i data-lucide="shopping-bag" class="w-4 h-4 text-candelaria-purple"></i> Tienda
            </button>
        </nav>
    </div>

    <div class="max-w-7xl mx-auto px-4 pb-20">

        <!-- Filtros y Opciones (Simulado) -->
        <div
            class="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <div class="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto">
                <button
                    class="bg-purple-600 text-white px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap">Todas</button>
                <button
                    class="bg-gray-100 text-gray-600 hover:bg-gray-200 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap">Ropa</button>
                <button
                    class="bg-gray-100 text-gray-600 hover:bg-gray-200 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap">Artesanía</button>
                <button
                    class="bg-gray-100 text-gray-600 hover:bg-gray-200 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap">Souvenirs</button>
            </div>

            <div class="flex items-center gap-2">
                <span class="text-sm text-gray-500 font-medium hidden md:inline">Ordenar por:</span>
                <select id="orden-productos"
                    class="form-select bg-white border border-gray-300 text-gray-700 text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2.5">
                    <option value="nuevos">Nuevos</option>
                    <option value="precio-asc">Precio: Menor a Mayor</option>
                    <option value="precio-desc">Precio: Mayor a Menor</option>
                </select>
            </div>
        </div>

        <!-- Grid de Productos -->
        <div id="tienda-vacia" class="hidden text-center py-20">
            <div class="bg-gray-100 rounded-full h-24 w-24 flex items-center justify-center mx-auto mb-6">
                <i data-lucide="shopping-bag" class="w-10 h-10 text-gray-400"></i>
            </div>
            <h3 class="text-xl font-bold text-gray-900 mb-2">La tienda está vacía</h3>
            <p class="text-gray-500 max-w-md mx-auto">No hay productos disponibles por el momento. Intente más tarde.</p>
        </div>
        <div id="productos" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            <p class="col-span-full text-center text-gray-400 py-20">Cargando productos...</p>
        </div>

    </div>

    <!-- Floating Cart Button -->
    <a href="carrito.php"
        class="fixed bottom-6 right-6 z-50 bg-white text-purple-700 p-4 rounded-full shadow-2xl border-2 border-purple-100 hover:scale-110 transition-transform group flex items-center justify-center gap-2">
        <div class="relative">
            <i data-lucide="shopping-cart" class="w-6 h-6 fill-current"></i>
            <span
                class="cart-count absolute -top-3 -right-3 bg-red-600 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full hidden border-2 border-white">0</span>
        </div>
        <span
            class="font-bold hidden group-hover:block whitespace-nowrap overflow-hidden transition-all duration-300">Ver
            Carrito</span>
    </a>

    <script src="https://unpkg.com/lucide@latest"></script>
    <script>
        lucide.createIcons();

        let productos = [];

        function imagenProducto(p) {
            if (!p.imagen_principal) return '../assets/placeholder.png';
            return /^(https?:)?\//.test(p.imagen_principal) ? p.imagen_principal : '../' + p.imagen_principal;
        }

        function pintarProductos() {
            const q = document.getElementById('store-search').value.toLowerCase().trim();
            const orden = document.getElementById('orden-productos').value;
            const lista = productos
                .filter(p => !q || p.nombre.toLowerCase().includes(q))
                .sort((a, b) => orden === 'precio-asc' ? a.precio - b.precio
                    : orden === 'precio-desc' ? b.precio - a.precio : b.id - a.id);
            document.getElementById('tienda-vacia').classList.toggle('hidden', productos.length > 0);
            document.getElementById('productos').innerHTML = lista.map(p => `
                <a href="producto.php?id=${p.id}" class="group block bg-white rounded-xl overflow-hidden border border-gray-100 product-card relative">
                    ${p.precio_oferta > 0 ? '<div class="absolute top-2 left-2 z-10 discount-badge text-white text-xs font-bold px-2 py-1 rounded-md shadow-sm">OFERTA</div>' : ''}
                    <div class="aspect-[1/1] overflow-hidden bg-gray-100 relative">
                        <img src="${imagenProducto(p)}" alt="${p.nombre}" loading="lazy"
                            class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500">
                        <button onclick="event.preventDefault(); addToCart(${p.id})"
                            class="absolute bottom-3 right-3 bg-white text-purple-700 p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 hover:bg-purple-50">
                            <i data-lucide="shopping-cart" class="w-5 h-5"></i>
                        </button>
                    </div>
                    <div class="p-4">
                        <h3 class="text-gray-900 font-medium text-sm md:text-base line-clamp-2 h-10 md:h-12 leading-snug mb-1">${p.nombre}</h3>
                        <div class="flex items-baseline gap-1 mt-auto">
                            <span class="text-2xl font-bold text-gray-900">S/ ${p.precio}</span>
                            ${p.precio_oferta > 0 ? `<span class="text-sm text-gray-400 line-through">S/ ${p.precio_oferta}</span>` : ''}
                        </div>
                        <button onclick="event.preventDefault(); addToCart(${p.id})"
                            class="md:hidden w-full mt-3 bg-gray-50 text-gray-700 font-bold py-2 rounded-lg text-sm border border-gray-200 active:bg-purple-100 active:border-purple-200 login-to-buy">
                            Agregar
                        </button>
                    </div>
                </a>`).join('') || (productos.length ? '<p class="col-span-full text-center text-gray-400 py-10">Sin resultados.</p>' : '');
            lucide.createIcons();
        }

        async function cargarProductos() {
            try {
                const r = await fetch('/microservisiosPHP/tienda/api/v1/productos');
                if (!r.ok) throw new Error('HTTP ' + r.status);
                productos = (await r.json()).items;
            } catch (e) {
                console.error('Error cargando productos:', e);
                productos = [];
            }
            pintarProductos();
        }

        function addToCart(productId) {
            const p = productos.find(x => x.id === productId);
            if (!window.Tienda || !p) return;
            window.Tienda.addItem(productId, 1, {
                nombre: p.nombre, precio: p.precio, imagen: imagenProducto(p), whatsapp: p.numero_whatsapp
            });
        }

        document.getElementById('store-search').addEventListener('input', pintarProductos);
        document.getElementById('orden-productos').addEventListener('change', pintarProductos);
        cargarProductos();
    </script>

    <!-- Tienda Core JS -->
    <script src="../assets/js/tienda.js?v=<?= time() ?>"></script>

    <?php
    // Critical: Include Auth Modal & JS
    if (function_exists('getAuthModalHTML')) {
        echo getAuthModalHTML();
        // El modal incluye assets/js/auth-core.js; getAuthJS() (abajo) agrega la lógica de la sesión
    }

    // Explicitly include JS helper if separate
    if (function_exists('getAuthJS')) {
        echo getAuthJS();
    }
    ?>
</body>

</html>