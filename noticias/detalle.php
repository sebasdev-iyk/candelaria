<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Noticias - Candelaria</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&family=Open+Sans:wght@400;600&display=swap"
        rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: { candelaria: { purple: '#4c1d95', gold: '#fbbf24', lake: '#0ea5e9' } },
                    fontFamily: { heading: ['Montserrat', 'sans-serif'], sans: ['Open Sans', 'sans-serif'] }
                }
            }
        }
    </script>
    <style>
        .article-content p {
            margin-bottom: 1.5rem;
            line-height: 1.8;
            color: #374151;
            font-size: 1.1rem;
        }

        .article-content h2,
        .article-content h3 {
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            color: #1f2937;
            margin-top: 2rem;
            margin-bottom: 1rem;
        }

        .article-content img {
            border-radius: 0.5rem;
            max-width: 100%;
            height: auto;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            margin: 2rem 0;
        }
    </style>
</head>

<body class="bg-gray-50">
    <!-- Header -->
    <!-- Navbar -->
    <?php
    $headerDepth = 1;
    $activePage = 'noticias';
    include '../includes/standard-header.php';
    ?>

    <main class="max-w-4xl mx-auto px-4 py-10">
        <!-- La llena el script de abajo con /microservisiosPHP/noticias/api/v1/noticias/{id} -->
        <div id="noticia"><div class="text-center py-20 text-gray-400">Cargando...</div></div>
    </main>

    <?php
    $footerDepth = 1;
    include '../includes/standard-footer.php';
    ?>

    <!-- Auth Modal & Logic -->
    <?= getAuthModalHTML() ?>
    <?= getAuthJS() ?>

    <script>
        function hace(fecha) {
            const seg = (Date.now() - new Date(fecha.replace(' ', 'T'))) / 1000;
            if (seg < 3600) return 'Hace ' + Math.max(1, Math.floor(seg / 60)) + ' min';
            if (seg < 86400) return 'Hace ' + Math.floor(seg / 3600) + ' horas';
            return 'Hace ' + Math.floor(seg / 86400) + ' días';
        }

        function noEncontrada() {
            document.getElementById('noticia').innerHTML = `
                <div class="text-center py-20">
                    <h1 class="text-4xl font-bold text-gray-300 mb-4">404</h1>
                    <p class="text-gray-500 text-xl">La noticia que buscas no existe o ha sido eliminada.</p>
                    <a href="index.php" class="inline-block mt-8 bg-candelaria-purple text-white px-6 py-3 rounded-full font-bold hover:bg-purple-800 transition-colors">Volver a Noticias</a>
                </div>`;
        }

        async function cargarNoticia() {
            const id = parseInt(new URLSearchParams(location.search).get('id'), 10);
            if (!id) return noEncontrada();
            let n;
            try {
                const r = await fetch('/microservisiosPHP/noticias/api/v1/noticias/' + id);
                if (!r.ok) return noEncontrada();
                n = (await r.json()).item;
            } catch (e) {
                return noEncontrada();
            }
            const tmp = document.createElement('textarea');
            tmp.innerHTML = n.titulo;
            document.title = tmp.value + ' - Candelaria';
            // contenido: HTML ya limpiado por la API
            document.getElementById('noticia').innerHTML = `
                <article class="bg-white rounded-2xl shadow-xl overflow-hidden">
                    ${n.imagen_principal ? `<img src="${n.imagen_principal}" class="w-full h-[400px] object-cover" alt="">` : ''}
                    <div class="p-8 md:p-12">
                        <div class="flex items-center gap-4 mb-6 text-sm">
                            <span class="bg-candelaria-purple text-white px-3 py-1 rounded-full font-bold uppercase">${n.categoria || ''}</span>
                            <span class="text-gray-500 flex items-center gap-1"><i data-lucide="clock" class="w-4 h-4"></i> ${hace(n.fecha_publicacion)}</span>
                        </div>
                        <h1 class="text-3xl md:text-5xl font-bold font-heading text-gray-900 mb-8 leading-tight">${n.titulo}</h1>
                        <div class="article-content">${n.contenido || ''}</div>
                        <div class="mt-12 pt-8 border-t border-gray-100 flex justify-between items-center">
                            <div class="text-gray-500 text-sm">Por <span class="font-bold text-gray-800">${n.autor || 'Redacción'}</span></div>
                            <div class="flex gap-4">
                                <a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}" class="text-blue-600 hover:text-blue-800 transition-colors"><i data-lucide="facebook" class="w-6 h-6"></i></a>
                                <a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(location.href)}" class="text-green-500 hover:text-green-700 transition-colors"><i data-lucide="share-2" class="w-6 h-6"></i></a>
                            </div>
                        </div>
                    </div>
                </article>`;
            lucide.createIcons();
        }

        cargarNoticia();
    </script>
</body>

</html>