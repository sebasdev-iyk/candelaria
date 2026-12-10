<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Noticias - Candelaria 2025</title>
    <link
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;800;900&family=Poppins:wght@300;400;500;600&display=swap"
        rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/lucide@latest/dist/umd/lucide.min.js"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: { candelaria: { purple: '#4c1d95', gold: '#fbbf24', lake: '#0ea5e9', light: '#f5f3ff' } },
                    fontFamily: { sans: ['Open Sans', 'sans-serif'], heading: ['Montserrat', 'sans-serif'] }
                }
            }
        }
    </script>
    <style>
        body {
            font-family: 'Open Sans', sans-serif;
            background-color: #f8fafc;
        }

        h1,
        h2,
        h3,
        h4,
        h5,
        h6 {
            font-family: 'Montserrat', sans-serif;
        }



        .news-card-img {
            transition: transform 0.5s ease;
        }

        .news-card:hover .news-card-img {
            transform: scale(1.05);
        }
    </style>
    <!-- Spark Effect CSS -->
    <link rel="stylesheet" href="../assets/css/sparks.css">
</head>

<body>
    <!-- Navbar -->
    <?php
    $headerDepth = 1;
    $activePage = 'noticias';
    include '../includes/standard-header.php';
    ?>

    <!-- Breaking News Ticker -->
    <div class="bg-gray-900 border-b border-gray-800">
        <div class="max-w-7xl mx-auto flex flex-col md:flex-row">
            <div
                class="bg-red-600 text-white font-bold px-6 py-3 text-sm tracking-wide uppercase flex items-center shrink-0">
                Noticias de última hora</div>
            <div class="flex-1 bg-gray-900 text-white px-6 py-3 flex items-center min-w-0 overflow-hidden">
                <div id="ticker" class="truncate text-sm font-medium whitespace-nowrap animate-marquee"></div>
            </div>
        </div>
    </div>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <!-- Portada: la más reciente + las 2 siguientes (las llena el script de abajo) -->
        <div id="portada" class="mb-12">
            <div class="text-center py-20 text-gray-400">Cargando noticias...</div>
        </div>

        <!-- Section: Vive Puno -->
        <div class="mb-8 flex items-center gap-3">
            <i class="fas fa-newspaper text-candelaria-purple text-2xl"></i>
            <h2 class="text-2xl font-bold font-heading text-gray-800 uppercase tracking-wide">Vive Puno</h2>
            <div class="flex-1 h-1 bg-gradient-to-r from-gray-200 to-transparent ml-4"></div>
        </div>

        <div id="grilla" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"></div>
    </main>

    <?php
    $footerDepth = 1;
    include '../includes/standard-footer.php';
    ?>
    <script>lucide.createIcons();</script>
    <script src="../assets/js/spark-effect.js"></script>

    <!-- Auth Modal and Dropdown -->
    <?= getAuthModalHTML() ?>
    <?= getAuthJS() ?>
    <script>
        // Noticias desde el módulo microservisiosPHP/noticias (los textos llegan ya escapados).
        const SIN_FOTO = 'https://picsum.photos/800/600';

        function hace(fecha) {
            const seg = (Date.now() - new Date(fecha.replace(' ', 'T'))) / 1000;
            if (seg < 3600) return 'Hace ' + Math.max(1, Math.floor(seg / 60)) + ' min';
            if (seg < 86400) return 'Hace ' + Math.floor(seg / 3600) + ' horas';
            return 'Hace ' + Math.floor(seg / 86400) + ' días';
        }

        function tarjetaGrande(n, principal) {
            return `
                <a href="detalle.php?id=${n.id}" class="${principal ? 'lg:col-span-2 h-[300px] lg:h-full' : 'h-full'} relative group overflow-hidden news-card block">
                    <img src="${n.imagen_principal || SIN_FOTO}" class="absolute inset-0 w-full h-full object-cover news-card-img" alt="">
                    <div class="absolute inset-0 bg-gradient-to-t ${principal ? 'from-black via-black/40 to-transparent opacity-90' : 'from-black/90 via-black/20 to-transparent'}"></div>
                    <div class="absolute bottom-0 left-0 ${principal ? 'p-6 md:p-8' : 'p-5'} w-full">
                        <span class="inline-block ${principal ? 'bg-candelaria-gold text-black' : 'bg-blue-600 text-white'} text-xs font-bold px-2 py-1 rounded mb-2 uppercase">${n.categoria || ''}</span>
                        <p class="text-gray-300 text-xs mb-2">${hace(n.fecha_publicacion)}</p>
                        <h${principal ? 2 : 3} class="${principal ? 'text-2xl md:text-3xl lg:text-4xl mb-2 group-hover:underline decoration-candelaria-gold underline-offset-4' : 'text-xl group-hover:text-candelaria-gold transition-colors'} font-bold text-white leading-tight font-heading">${n.titulo}</h${principal ? 2 : 3}>
                        ${principal ? `<p class="text-gray-300 text-sm md:text-base line-clamp-2 md:line-clamp-none max-w-2xl">${n.resumen || ''}</p>` : ''}
                    </div>
                </a>`;
        }

        function tarjeta(n) {
            return `
                <article class="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col h-full group">
                    <div class="h-48 relative overflow-hidden">
                        <img src="${n.imagen_principal || SIN_FOTO}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="">
                        <div class="absolute top-3 left-3 bg-white/90 backdrop-blur text-xs font-bold px-2 py-1 rounded shadow-sm text-gray-800">${n.categoria || ''}</div>
                    </div>
                    <div class="p-5 flex-1 flex flex-col">
                        <span class="text-xs text-gray-500 font-medium mb-2">${hace(n.fecha_publicacion)}</span>
                        <h3 class="text-lg font-bold text-gray-800 mb-2 leading-tight group-hover:text-candelaria-purple transition-colors">
                            <a href="detalle.php?id=${n.id}">${n.titulo}</a>
                        </h3>
                        <p class="text-gray-500 text-sm line-clamp-3 mb-4">${n.resumen || ''}</p>
                        <div class="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                            <span class="text-xs text-gray-400">Por ${n.autor || 'Redacción'}</span>
                            <a href="detalle.php?id=${n.id}" class="text-candelaria-purple text-sm font-bold hover:underline">Leer más</a>
                        </div>
                    </div>
                </article>`;
        }

        async function cargarNoticias() {
            const portada = document.getElementById('portada');
            let items = [];
            try {
                const r = await fetch('/microservisiosPHP/noticias/api/v1/noticias?limite=7');
                if (!r.ok) throw new Error('HTTP ' + r.status);
                items = (await r.json()).items;
            } catch (e) {
                console.error('Error cargando noticias:', e);
            }

            document.getElementById('ticker').innerHTML = items.slice(0, 5).map(n =>
                `<span class="mr-8"><span class="text-red-400 mr-2">${hace(n.fecha_publicacion)}:</span>${n.titulo}</span>`).join('');

            if (!items.length) {
                portada.innerHTML = `
                    <div class="text-center py-20 bg-white rounded-xl shadow-sm">
                        <i data-lucide="newspaper" class="w-16 h-16 text-gray-300 mx-auto mb-4"></i>
                        <h2 class="text-2xl font-bold text-gray-400">No hay noticias destacadas</h2>
                    </div>`;
            } else {
                portada.className = 'grid grid-cols-1 lg:grid-cols-3 gap-1 h-auto lg:h-[500px] mb-12';
                portada.innerHTML = tarjetaGrande(items[0], true) +
                    `<div class="grid grid-cols-1 grid-rows-2 gap-1 h-[400px] lg:h-full">${items.slice(1, 3).map(n => tarjetaGrande(n, false)).join('')}</div>`;
            }
            document.getElementById('grilla').innerHTML = items.slice(3, 7).map(tarjeta).join('');
            lucide.createIcons();
        }

        cargarNoticias();
    </script>
</body>

</html>