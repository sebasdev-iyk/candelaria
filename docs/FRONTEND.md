# Guía del frontend · Candelaria 2026

Cómo está hecho el sitio público, qué hace cada página y cómo cambiarlo sin romper nada.
Escrita leyendo el código el 2026-12-23 (commit `95fc73b`).

**Índice**

1. [La idea en un minuto](#1-la-idea-en-un-minuto)
2. [Levantarlo en tu máquina](#2-levantarlo-en-tu-máquina)
3. [Mapa de carpetas](#3-mapa-de-carpetas)
4. [Cómo se arma una página](#4-cómo-se-arma-una-página)
5. [Sesión del visitante](#5-sesión-del-visitante)
6. [Página por página](#6-página-por-página)
7. [Tienda y carrito](#7-tienda-y-carrito)
8. [Chatbot](#8-chatbot)
9. [Qué API usa cada página](#9-qué-api-usa-cada-página)
10. [Estilos, iconos y librerías](#10-estilos-iconos-y-librerías)
11. [Recetas: cambios comunes](#11-recetas-cambios-comunes)
12. [Problemas conocidos](#12-problemas-conocidos)
13. [Archivos que ya no se usan](#13-archivos-que-ya-no-se-usan)

---

## 1. La idea en un minuto

El sitio es **PHP + HTML + JavaScript puro**. No hay React, ni npm, ni paso de compilación: editas un
archivo, recargas el navegador y ves el cambio.

Este repo **no se conecta a la base de datos**. El trabajo se reparte así:

- **PHP** solo arma la página: pega la cabecera, el pie y el modal de login. También mira si existe la
  cookie de sesión.
- **JavaScript** pide los datos a las APIs de `microservisiosPHP` (otro repo) y dibuja las tarjetas,
  tablas y mapas.

```mermaid
flowchart LR
    V[Visitante] --> P["candelaria/ (este repo)<br/>PHP arma la página"]
    P --> J["JavaScript en el navegador"]
    J -- "fetch()" --> A["microservisiosPHP/<br/>un servicio por tema"]
    A --> B[(Base de datos)]
    C["candelaria-admin/<br/>panel"] --> A
```

Si un dato sale mal (un precio, un horario de una danza), casi siempre se corrige en el panel o en el
servicio. Si se **ve** mal, se corrige aquí. La excepción son los textos escritos a mano en el código;
están señalados en la [sección 6](#6-página-por-página).

---

## 2. Levantarlo en tu máquina

Las carpetas tienen que estar una al lado de la otra, porque el sitio llama a `/microservisiosPHP/...`:

```
proyects/candelaria/
├── candelaria/          ← este repo
├── microservisiosPHP/   ← las APIs
└── dev-router.php       ← imita las rutas del servidor real
```

Desde la carpeta que las contiene:

```bash
cd ~/proyects/candelaria
php -S localhost:8000 dev-router.php
```

Luego abre <http://localhost:8000/candelaria/>.

- **Abre siempre con `/candelaria/`.** Varias rutas están escritas así en el código (por ejemplo
  `/candelaria/assets/js/auth-core.js`). Si sirves el repo desde la raíz, el login no carga.
- **Si la página abre pero sale "Error al cargar…"**, el sitio está bien. Lo que falla es la API o su
  base de datos; revisa el `.env` de `microservisiosPHP`.
- **Las fotos subidas no están en git.** `assets/uploads/` solo trae su `.htaccess`, así que en local
  muchas danzas saldrán con la imagen de reemplazo.
- **Hace falta internet**, porque Tailwind, los iconos y los mapas se cargan desde CDN.

En producción va en `httpdocs/candelaria`, al lado de `httpdocs/microservisiosPHP`.

---

## 3. Mapa de carpetas

```
candelaria/
├── index.php                 Portada: video, contador y buscador de danzas
├── perfil.php                Mi perfil y mis reservas (requiere sesión)
├── puntajes.php              Tabla de puntajes
├── contacto.php  privacy.php  terms.php  delete-data.php    Páginas informativas
├── forgot_password.php  reset_password.php                  Recuperar contraseña
├── styles.css                Estilos base (portada y tienda)
│
├── includes/                 ★ Piezas que comparten las páginas
│   ├── standard-header.php   Logo, menú, botón EN TIEMPO REAL, menú móvil
│   ├── standard-footer.php   Pie + modal de login + chatbot
│   ├── auth-header.php       Botón y modal de login, avisos (toasts), Google Analytics
│   └── grok-chatbot.php      HTML del chatbot
│
├── assets/
│   ├── js/auth-core.js       ★ Sesión: único que habla con la API de login
│   ├── js/tienda.js          ★ Carrito y pedidos
│   ├── js/spark-effect.js    Chispas del logo (con css/sparks.css)
│   ├── orden.pdf             Programación descargable
│   ├── hoteles/              Fotos de hoteles
│   └── uploads/              Fotos subidas desde el panel (no están en git)
│
├── horarios_y_danzas/        "Festividad": danzas, programación, simulador y consultas
├── cultura/                  Historia, conjuntos, danzas, ganadores y cronología
├── servicios/                Hospedajes, gastronomía, transporte y turismo
│   └── Hospedajes/hotel.php  Ficha del hotel y reservas
├── noticias/                 Portada de noticias y detalle
├── live-platform/            En vivo: transmisión + chat, puntajes y mapa
├── tienda/                   Productos, detalle y carrito
├── chatbot/                  CSS, JS y videos del asistente
└── principal/                Video de fondo, logo e imágenes de portada
```

Con los marcados con ★ ten más cuidado: un error ahí afecta a muchas páginas a la vez.

---

## 4. Cómo se arma una página

Casi todas tienen esta forma:

```php
<body>
    <?php
    $headerDepth = 1;            // cuántas carpetas hay que subir hasta la raíz
    $activePage  = 'noticias';   // qué opción del menú se pinta de dorado
    include '../includes/standard-header.php';
    ?>

    <main> ...contenido... </main>

    <?php
    $footerDepth = 1;
    include '../includes/standard-footer.php';
    ?>

    <script> /* fetch a la API y dibujar */ </script>
</body>
```

### `$headerDepth` y `$footerDepth`

Sirven para que los enlaces e imágenes funcionen desde cualquier carpeta. Con `1`, el código antepone
`../`; con `2`, `../../`.

| Dónde está la página | Valor |
|---|---|
| Raíz (`perfil.php`) | `0` |
| Una carpeta (`noticias/index.php`) | `1` |
| Dos carpetas (`servicios/Hospedajes/hotel.php`) | `2` |

Si el logo sale roto o el menú lleva a un 404, lo primero que hay que revisar es este número.

### `$activePage`

Valores que iluminan el menú: `horarios`, `cultura`, `servicios`, `noticias`. Con cualquier otro valor
la página funciona igual, solo que no se marca ninguna opción.

### Lo que trae el pie

`standard-footer.php` no es solo el pie. También imprime el **modal de login**, el **JavaScript de
sesión**, **Google Analytics** y el **chatbot**.

Verás páginas que además llaman a `getAuthModalHTML()` y `getAuthJS()`. No se duplica nada: ambas
funciones recuerdan si ya se imprimieron y la segunda vez no devuelven nada.

### Páginas que no siguen el molde

| Página | Diferencia |
|---|---|
| `live-platform/index.php` y `tienda/*.php` | Cabecera estándar, **sin pie**, y por eso sin chatbot |
| `puntajes.php` | Barra propia arriba, pie estándar |
| `servicios/Hospedajes/hotel.php` | Cabecera propia, pie estándar |
| `forgot_password.php`, `reset_password.php` | Sin cabecera ni pie; solo cargan `auth-core.js` |

---

## 5. Sesión del visitante

### Dónde vive la sesión

En una cookie llamada `cdl_session`, creada por el servicio `auth`. Es **HttpOnly**: JavaScript no la
puede leer, y así un script malicioso no se la puede robar. El navegador la envía solo en cada
petición. Por eso en este código no hay tokens guardados en ningún lado.

### Qué pasa al abrir una página

```mermaid
sequenceDiagram
    participant N as Navegador
    participant P as PHP (este repo)
    participant C as AuthCore (JS)
    participant A as API auth

    N->>P: Pide la página (con la cookie, si tiene)
    P->>N: HTML con el botón "Ingresar" o el avatar
    Note over P: Solo mira si la cookie EXISTE.<br/>No sabe si es válida.
    alt Hay cookie
        C->>A: GET /me
        A-->>C: Usuario, o 401 si la sesión venció
    else No hay cookie
        Note over C: No pregunta: ya sabe que no hay sesión
    end
    C->>N: Corrige el botón y pone nombre y foto
```

PHP adivina para que el botón no parpadee, y JavaScript confirma. **La seguridad real está en la API**:
aunque alguien fuerce la pantalla en su navegador, la API rechaza la petición si no hay sesión válida.

### Cómo usar `AuthCore`

```js
const user = await AuthCore.ready;   // espera la respuesta: usuario o null
AuthCore.user                        // usuario actual, sin esperar

await AuthCore.signInWithEmail(correo, clave);
await AuthCore.signUpWithEmail(nombre, correo, clave);
await AuthCore.updateProfile({ name });
await AuthCore.uploadPicture(archivo);
await AuthCore.signOut();
```

Estas funciones **no lanzan errores**: devuelven un objeto con `error`, que hay que revisar.

```js
const { user, error } = await AuthCore.signInWithEmail(correo, clave);
if (error) return showToast(error.message, 'error');
```

El usuario tiene esta forma:
`{ id, name, email, picture, provider, providers, email_verified, has_password }`.

### Los dos eventos (se parecen mucho)

| Evento | Quién lo lanza | Cuándo usarlo |
|---|---|---|
| `auth-change` | `auth-core.js` | Cambió la sesión |
| `auth-changed` (con **d**) | `auth-header.php` | La cabecera ya se actualizó y `window.currentUser` está listo |

La tienda y la ficha de hotel escuchan `auth-changed`. El chat en vivo escucha `auth-change`.

### Funciones globales útiles

Las define `auth-header.php`:

- `openAuthModal()` y `closeAuthModal()`: abrir y cerrar el login.
- `showToast(mensaje, tipo)`: aviso abajo a la derecha. Tipos: `success`, `error`, `warning`, `info`.
- `handleLogout()`: pide confirmación, cierra la sesión y recarga.

`servicios/index.php`, `hotel.php` y `cultura.php` declaran además su propio `showToast`.

### Google y Facebook

`signInWithGoogle()` lleva a Google y vuelve a la misma página con `?auth=ok` o `?auth_error=...`.
AuthCore muestra el aviso y limpia la URL.

El botón de **Facebook está oculto a propósito** hasta terminar la app en Meta. Se activa cambiando
`AUTH_FACEBOOK_VISIBLE` a `true` en `includes/auth-header.php:12`.

### Recuperar la contraseña

`forgot_password.php` pide el correo → la API envía un enlace → `reset_password.php?token=...` guarda
la nueva clave.

### Páginas con bloqueo

- **Ficha de hotel y detalle de producto:** sin sesión se ven borrosas, con un formulario de login
  encima. PHP lo decide con `$isGuest`.
- **Perfil:** sin sesión redirige a la portada.

---

## 6. Página por página

### Portada · `index.php`

Video de fondo, contador regresivo y buscador de danzas.

Las danzas usan una técnica que se repite en el sitio: se descargan **todas una sola vez**
(`loadAllDanzasIntoRam`) y desde ahí se busca, se filtra y se pagina **en memoria**, de 12 en 12. Por
eso el buscador responde al instante y no llama a la API con cada letra.

```
RAM_DANZAS  →  filterAndRender()  →  filteredDanzas  →  renderCurrentPage()
  (todas)      categoría + texto       (resultado)        (12 tarjetas)
```

"Ver Detalles" lleva a `horarios_y_danzas/index.php?danzaId=ID#danzas`. El botón EN TIEMPO REAL hace una
animación de cortina de 2 segundos antes de cambiar de página (`playTransition`).

### Festividad · `horarios_y_danzas/index.php`

Cuatro pestañas. La elegida queda en la URL (`#programacion`), así que se puede compartir el enlace.

| Pestaña | De dónde salen los datos |
|---|---|
| `#danzas` (por defecto) | API de danzas |
| `#programacion` | **Escrito a mano**: arreglo `eventos` |
| `#simulador` | **Escrito a mano**: arreglo `danzasOriginarias` |
| `#consultas` | **Escrito a mano**: arreglo `faqs` |

- El **simulador** calcula quién debería estar bailando: parte del 31 de enero de 2026 a las 7:00 a. m.,
  hora de Puno, y da 10 minutos a cada conjunto. Es una estimación. No sabe si hubo retrasos.
- Con `?danzaId=ID` se muestra solo esa danza y se abre su ventana de detalle.

### Cultura · `cultura/cultura.php`

Cinco pestañas: historia, conjuntos, danzas, ganadores y cronología. **Todo el contenido está escrito en
el código**, no usa ninguna API:

- Textos: en el HTML de `cultura.php`.
- Pestaña de danzas: arreglos PHP en `cultura/danzas_content.php`.
- Ventanas de ganadores: `ganadoresData` (`cultura/cultura.php:2569`).
- Ventanas de conjuntos: `conjuntosData` (`cultura/cultura.php:3035`), que también alimenta el PDF
  descargable (`generatePDF`).

La última pestaña abierta se recuerda en `localStorage`, con la clave `activeCulturaTab`.

### Servicios · `servicios/index.php`

Hospedajes, restaurantes, transporte y turismo en una sola página con mapa. La pestaña Tienda es un
enlace a `tienda/`.

1. `fetchServices()` llama a las cuatro APIs a la vez.
2. `mapItem()` convierte cada respuesta al **mismo formato** (`name`, `price`, `image`, `lat`…). Así una
   sola función dibuja las cuatro categorías.
3. `renderCards()` dibuja las tarjetas y `updateMap()` pone los puntos en el mapa.

Se puede abrir en una pestaña concreta con `?tab=hospedajes`, `restaurantes`, `transporte` o `info`
(`info` es Turismo).

Al hacer clic, un hotel lleva a su ficha; los demás abren una ventana de detalle. Si un registro no
tiene coordenadas, su punto cae en el centro de Puno.

### Ficha de hotel · `servicios/Hospedajes/hotel.php?id=ID`

```
Carga hotel y habitaciones → elige fechas → consulta disponibilidad
   → elige habitación → confirma → POST /reservas → queda "pendiente"
```

- La reserva nace **pendiente** y el hotel la confirma desde el panel.
- El total que se ve antes de confirmar lo calcula el navegador como referencia. El definitivo lo
  calcula la API.
- Cada visitante puede calificar un hotel una sola vez.

### Noticias · `noticias/index.php` y `detalle.php?id=ID`

Trae las 7 últimas: 1 grande, 2 medianas y 4 en la grilla. Las 5 primeras pasan también por la cinta
superior.

### En vivo · `live-platform/index.php`

Tres vistas, que se abren directo con `#live`, `#scores` o `#map`. Toda la lógica está en
`live-platform/script.js`.

| Vista | Qué hace | Cada cuánto consulta |
|---|---|---|
| Transmisión | Video y canales recomendados; `?id=ID` elige uno | Al cargar |
| Chat | Mensajes nuevos; se necesita sesión para escribir | 2 s |
| Espectadores | Avisa "sigo aquí" y recibe el total | 10 s |
| Puntajes | Ranking con filtros por fecha y buscador | Al cargar y con el botón ↻ |
| Mapa | Conjuntos que están en el recorrido ahora | 2 s desde que se abre |

No usa WebSockets: pregunta cada cierto tiempo. El chat pide solo lo posterior al último mensaje
(`?desde=ID`), así que cada consulta es liviana.

Los botones de fecha de los puntajes están fijos para 2026: 31 de enero y 1 de febrero (autóctonas); 8,
9 y 10 de febrero (luces).

### Puntajes · `puntajes.php`

Tabla simple con medallas: puntaje de estadio + puntaje de parada = total. Ninguna otra página la
enlaza; el público llega a los puntajes por En vivo.

### Perfil · `perfil.php`

Muestra los datos de la cuenta, permite cambiar nombre y foto, y lista las reservas. Solo se pueden
cancelar las pendientes.

### Informativas

`contacto.php`, `privacy.php`, `terms.php` y `delete-data.php` son texto fijo. Ninguna envía
formularios.

---

## 7. Tienda y carrito

| Archivo | Función |
|---|---|
| `tienda/index.php` | Lista, buscador y orden por precio |
| `tienda/producto.php?id=ID` | Detalle (requiere sesión) |
| `tienda/carrito.php` | Carrito y datos de envío |
| `assets/js/tienda.js` | Toda la lógica: objeto `window.Tienda` |

### Dónde se guarda el carrito

En dos lugares: `localStorage` (`candelaria_cart`), para que responda rápido, y en el servidor, para que
el visitante lo encuentre en otro dispositivo. Al iniciar sesión:

- Si el servidor tiene productos, **gana el servidor** y reemplaza al local.
- Si el servidor está vacío, se sube el local.

Para agregar productos hay que tener sesión; si no, se abre el login.

### Cómo termina una compra

No hay pago en línea. El pedido se registra y se coordina por WhatsApp:

1. `Tienda.checkout()` envía **solo id y cantidad** a `POST /pedidos`.
2. La API calcula precios y total, y guarda el pedido. Por eso nadie puede cambiar un precio desde el
   navegador.
3. Se abre WhatsApp con el mensaje que preparó la API y se vacía el carrito.

La ventana de WhatsApp se abre vacía **antes** de llamar a la API. Es intencional: si se abriera
después, el navegador la bloquearía como ventana emergente.

---

## 8. Chatbot

Lo forman `includes/grok-chatbot.php` (HTML), `chatbot/style.css` y `chatbot/script.js`. Aunque el
archivo se llame *grok*, el sitio solo habla con `/microservisiosPHP/chatbot/api/v1/chat`; qué IA hay
detrás lo decide ese servicio.

- Envía la pregunta junto con los **últimos 6 mensajes**, para entender cosas como "¿y a qué hora?".
- El historial vive en memoria y se pierde al cambiar de página.
- `formatText()` neutraliza el HTML antes de mostrar nada, y solo después aplica negritas y enlaces.
  **No cambies ese orden**: es lo que impide que un mensaje ejecute código.
- El avatar es `chatbot/assets/chatbotggs.webm`. Se dibuja en un canvas y se borra el fondo **negro** en
  cada cuadro. Si cambias el video, usa fondo negro; la sensibilidad es `TOLERANCE`
  (`chatbot/script.js:17`).
- Las burbujas de pensamiento están desactivadas (`chatbot/script.js:132`).

Para abrirlo o cerrarlo desde otra parte: `toggleChatbot()`.

---

## 9. Qué API usa cada página

Todas empiezan con `/microservisiosPHP/`. 🔒 = necesita sesión.

| Página | Llamadas |
|---|---|
| Todas las que tienen login | `auth/api/v1/me`, `/login`, `/register`, `/logout`, `/oauth/...` |
| Portada y Festividad | `danzas/api/v1/danzas` |
| Puntajes | `danzas/api/v1/puntajes` |
| Servicios | `hospedajes/api/v1/hospedajes`, `gastronomia/api/v1/restaurantes`, `transporte/api/v1/servicios`, `turismo/api/v1/servicios` |
| Hotel | `hospedajes/api/v1/hospedajes/{id}` y sus `/habitaciones`, `/disponibilidad`, `/calificaciones` (🔒 al calificar); `POST /reservas` 🔒 |
| Perfil | `hospedajes/api/v1/mis-reservas` 🔒, `/mis-reservas/{id}/cancelar` 🔒, `auth/api/v1/me/picture` 🔒 |
| Noticias | `noticias/api/v1/noticias?limite=7`, `/noticias/{id}` |
| En vivo | `envivos/api/v1/envivos`, `/envivos/{id}/chat` (🔒 al escribir), `/envivos/{id}/latido`; `danzas/api/v1/danzas`; `mapa/api/v1/ruta` y `/recorrido` |
| Tienda | `tienda/api/v1/productos`, `/productos/{id}`, `/carrito` 🔒, `/pedidos` 🔒 |
| Chatbot | `chatbot/api/v1/chat` |

Lo que conviene saber:

- Las listas llegan en `items` y un registro suelto en `item`. Los errores traen `error`, un mensaje que
  se puede mostrar al visitante.
- Toda escritura lleva `Content-Type: application/json`. Sin eso la API responde 415. La excepción es
  subir la foto de perfil, que va como archivo.
- El detalle completo de campos y códigos está en `API-servicios.md`, en la carpeta que contiene los
  repos.

---

## 10. Estilos, iconos y librerías

No hay `package.json`: cada página carga por CDN lo que usa.

| Librería | Para qué |
|---|---|
| Tailwind (CDN) | Casi todos los estilos |
| Lucide | Iconos `<i data-lucide="...">` |
| Font Awesome | Iconos `<i class="fas ...">` (portada, en vivo, noticias, chatbot) |
| Leaflet + OpenStreetMap | Mapas de servicios, hotel y en vivo |
| Flatpickr | Calendario de reservas |
| jsPDF | PDF de conjuntos en Cultura |
| Google Fonts | Montserrat y Open Sans |

### Colores de la marca

| Clase | Color | Uso |
|---|---|---|
| `candelaria-purple` | `#4c1d95` | Principal |
| `candelaria-gold` | `#fbbf24` | Acentos y menú activo |
| `candelaria-lake` | `#0ea5e9` | Lago Titicaca |
| `candelaria-light` | `#f5f3ff` | Fondos suaves |

Estos colores **no son globales**: cada página repite su bloque `tailwind.config`. Si en una página nueva
`bg-candelaria-purple` no pinta nada, falta ese bloque.

### Dos cosas que confunden

- **Los iconos Lucide no aparecen solos** en contenido creado con JavaScript. Después de insertar HTML
  hay que llamar a `lucide.createIcons()`.
- **Caché:** `auth-core.js` lleva la fecha del archivo en la URL y se actualiza solo. `tienda.js`, el
  chatbot y el script de En vivo usan `time()`, así que se descargan de nuevo en cada visita.

### Rutas de las fotos

En los datos conviven tres formatos: URL completa, `/candelaria/assets/uploads/...` (lo que guarda hoy
el panel) y nombre suelto, de registros antiguos. Cada página los resuelve con su propia función:
`fixPhotoPath` (danzas), `fixImagePath` (hotel), `mapItem` (servicios) e `imagenProducto` (tienda). Pasa
siempre la foto por la función de su página.

---

## 11. Recetas: cambios comunes

### Crear una página nueva

Ejemplo para `mi-seccion/index.php`:

```php
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mi sección | Candelaria 2026</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest"></script>
    <script>
        tailwind.config = { theme: { extend: { colors: { candelaria: {
            purple: '#4c1d95', gold: '#fbbf24', lake: '#0ea5e9', light: '#f5f3ff'
        } } } } }
    </script>
</head>
<body class="bg-gray-50">
    <?php
    $headerDepth = 1;
    $activePage = 'mi-seccion';
    include '../includes/standard-header.php';
    ?>

    <main id="contenido" class="max-w-7xl mx-auto px-4 py-10">Cargando...</main>

    <?php
    $footerDepth = 1;
    include '../includes/standard-footer.php';
    ?>

    <script>
        async function cargar() {
            const cont = document.getElementById('contenido');
            try {
                const r = await fetch('/microservisiosPHP/danzas/api/v1/danzas');
                if (!r.ok) throw new Error('HTTP ' + r.status);
                const { items } = await r.json();
                cont.replaceChildren(...items.map(d => {
                    const p = document.createElement('p');
                    p.textContent = d.conjunto;
                    return p;
                }));
            } catch (e) {
                console.error(e);
                cont.textContent = 'No se pudo cargar. Intenta más tarde.';
            }
        }
        cargar();
    </script>
</body>
</html>
```

Para mostrar datos prefiere `textContent`. Con `innerHTML`, un texto que contenga etiquetas se ejecuta
como código. Las páginas actuales usan `innerHTML` en noticias, chat y productos confiando en que la API
ya entrega el texto limpio; no des eso por hecho con datos nuevos.

### Agregar una opción al menú

En `includes/standard-header.php` hay **dos menús**, escritorio y móvil: agrégala en ambos. Las páginas
con cabecera propia (`hotel.php` y los HTML de `servicios/`) se editan aparte.

### Pedir sesión para una acción

```js
if (!await AuthCore.ready) return openAuthModal();
```

`AuthCore.ready` guarda el resultado de **cuando cargó la página**. Si el visitante pudo iniciar sesión
después sin recargar, revisa `AuthCore.user`.

### Otros cambios frecuentes

| Quiero cambiar… | Dónde |
|---|---|
| Fecha del contador | `index.php:1993` |
| Calendario de actividades | arreglo `eventos` en `horarios_y_danzas/index.php` |
| Preguntas frecuentes | arreglo `faqs` en el mismo archivo |
| Orden del simulador | arreglo `danzasOriginarias` y `baseDate` en el mismo archivo |
| PDF de programación | reemplazar `assets/orden.pdf` con el mismo nombre |
| Enlace de Entradas | `includes/standard-header.php` (dos veces: escritorio y móvil) |
| Redes sociales y desarrolladores | `includes/standard-footer.php` |
| Fechas de los filtros de puntajes | `live-platform/index.php` y `live-platform/script.js` |
| Danzas, hoteles, noticias, productos | No se tocan aquí: se editan en el panel |

---

## 12. Problemas conocidos

Encontrados leyendo el código. Ninguno está corregido todavía.

### El visitante lo nota

| Problema | Dónde | Arreglo |
|---|---|---|
| El contador siempre dice "¡HA COMENZADO!": apunta a enero de **2025** | `index.php:1993` | Poner la fecha de la próxima edición |
| El número rojo del carrito nunca aparece: el JS busca `.cart-counter` y el HTML dice `cart-count` | `assets/js/tienda.js:168` | Usar el mismo nombre |
| Las fechas iniciales de reserva son de febrero de **2025**; si el visitante no las cambia, consulta fechas pasadas | `hotel.php:1274-1298` | Calcularlas desde hoy |
| "Reservar Ahora" en restaurantes, transporte y turismo dice "Solicitud enviada con éxito" pero **no envía nada** | ventana de detalle en `servicios/index.php` | Enlazar a WhatsApp o quitarlo |
| El corazón dice "Agregado a favoritos" y no guarda nada | `servicios/index.php` | Quitarlo o implementarlo |
| Esa misma ventana muestra "por noche" también en restaurantes y transporte | `servicios/index.php` | Mostrarlo solo en hospedajes |
| "Chatea ahora" siempre dice "Chat no disponible": llama a `toggleChat` y la función es `toggleChatbot` | `contacto.php:92` | Corregir el nombre |
| El formulario de delegados no envía nada | `cultura/cultura.php:1362` | Conectarlo o quitarlo |
| Los filtros Ropa, Artesanía y Souvenirs no hacen nada | `tienda/index.php` | Filtrar por `categoria` |
| "Miembro desde" siempre dice "Hoy" | `perfil.php` | La API no envía la fecha: agregarla o quitar la fila |
| Títulos y textos que aún dicen "2025" | servicios, noticias y hotel | Actualizar |

### Más técnicos

- **Falta `assets/placeholder.png`**, que la tienda usa cuando un producto no tiene foto.
- **Fotos de habitaciones:** al pasar de foto y en el resumen de la reserva no se usa `fixImagePath`, así
  que las rutas antiguas salen rotas (`hotel.php`, `updateRoomCarousel` y `selectRoom`).
- **`#simulador` no responde** si cambia el hash con la página ya abierta: falta en la lista del evento
  `hashchange` de Festividad.
- **`saveCart` está definida dos veces** en `tienda.js` (líneas 36 y 214). Vale la segunda; la primera se
  puede borrar.
- **Posible, sin reproducir:** en `carrito.php`, si la sesión responde antes de que arranque
  `tienda.js`, el aviso `auth-changed` se pierde y el carrito no se sincroniza en esa carga.
- **Moneda por confirmar:** hoteles y servicios muestran `$` y la tienda `S/`.
- **Peso:** `principal/` ocupa 72 MB y los videos del chatbot 45 MB. El video de fondo, de 24 MB, se
  descarga en la portada.
- **Muchos `console.log`** de depuración siguen activos.

---

## 13. Archivos que ya no se usan

Ninguna página del sitio los enlaza. Antes de borrarlos, confirma que no haya enlaces externos o
resultados de Google que apunten a las páginas.

| Archivo | Motivo |
|---|---|
| `servicios/{Hospedajes,Gastronomia,Transporte,Turismo}/index.html` | Los reemplazó `servicios/index.php`. Sus pestañas apuntan a `/servicios/...` sin `/candelaria` y dan 404 |
| `style.css` y `script.js` de esas cuatro carpetas | Ni esos HTML los cargan |
| `cultura/{historia-y-origen,conjuntos-folcloricos,ganadores-historicos,cronologia}/` | Los reemplazó `cultura/cultura.php` |
| `cultura/danzas-y-significados/` | Tiene CSS y JS, pero ninguna página |
| `script.js` y `assets/js/script.js` | Copias idénticas del contador antiguo |
| `assets/styles.css`, `assets/chatbot-widget.css` | Versiones anteriores |
| `principal/candelaria-backgroundOFF.mp4` | Video anterior, 42 MB |
| `test-palmares.html`, `temp_search.csv`, `test_speed.sql` | Pruebas |
| `api/.htaccess` | Quedó de las APIs que se borraron |

`servicios/Hospedajes/hotel.php` **sí se usa**: no borres esa carpeta completa.

**Documentos desactualizados:** `README.md`, `Chatbot.md`, `database_instructions.md` y los `.md` de
`chatbot/` describen la versión anterior, con base de datos, Supabase y `api/` dentro de este repo.
Cuando contradigan a esta guía, vale la guía.
