/**
 * AuthCore: inicio de sesión del sitio con el servicio propio (microservisiosPHP/auth).
 *
 * La sesión vive en la cookie "cdl_session" (HttpOnly): JavaScript no la ve, el navegador la envía
 * sola a /candelaria/api/... y al servicio. Por eso aquí no hay tokens: solo se llama a la API.
 *
 *   await AuthCore.ready                 -> usuario o null (consulta /me una vez por página)
 *   AuthCore.user                        -> usuario actual o null
 *   AuthCore.signInWithGoogle()          -> va a Google y vuelve a esta misma página
 *   AuthCore.signInWithEmail(email, pass) / signUpWithEmail(nombre, email, pass) -> {user, error}
 *   AuthCore.updateProfile({name, picture}) / uploadPicture(archivo) / signOut() / forgotPassword(email) / resetPassword(token, pass)
 *
 * Usuario: { id, name, email, picture, provider, email_verified, has_password, providers }
 * Cada cambio de sesión dispara el evento "auth-change" en window (detail = usuario o null).
 */
(function (window) {
    'use strict';
    if (window.AuthCore) return; // ya cargado en esta página

    const API = '/microservisiosPHP/auth/api/v1';
    let currentUser = null;

    function normalize(u) {
        if (!u || !u.id) return null;
        const providers = Array.isArray(u.providers) ? u.providers : [];
        return {
            id: u.id,
            name: u.name || (u.email ? u.email.split('@')[0] : 'Usuario'),
            email: u.email || null,
            picture: u.picture || null,
            provider: providers[0] || 'email',
            providers: providers,
            email_verified: !!u.email_verified,
            has_password: !!u.has_password
        };
    }

    function setUser(u) {
        currentUser = normalize(u);
        window.dispatchEvent(new CustomEvent('auth-change', { detail: currentUser }));
        return currentUser;
    }

    /** Llama al servicio. Devuelve el JSON; si falla lanza un Error con el mensaje del servicio. */
    async function call(method, path, body) {
        const opts = { method, credentials: 'same-origin', headers: {} };
        if (body !== undefined) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body);
        }
        let res, data;
        try {
            res = await fetch(API + path, opts);
            data = await res.json();
        } catch (e) {
            throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
        }
        if (!res.ok || data.success === false) {
            const err = new Error(data.error || data.message || 'Ocurrió un error. Intenta de nuevo.');
            err.code = data.code || null;
            err.status = res.status;
            throw err;
        }
        return data;
    }

    async function fetchMe() {
        // PHP ya sabe si hay sesión: sin sesión no hace falta preguntar (evita un 401 en la consola)
        if (window.AUTH_HAS_SESSION === false) {
            window.AUTH_HAS_SESSION = undefined; // las siguientes llamadas (refresh) sí consultan
            currentUser = null;
            return null;
        }
        try {
            const data = await call('GET', '/me');
            return setUser(data.user);
        } catch (e) {
            if (e.status !== 401) console.warn('[Auth] /me:', e.message);
            currentUser = null;
            return null;
        }
    }

    /** Ruta de esta página sin los parámetros que deja el login (?auth=ok, etc.). */
    function currentPath() {
        const url = new URL(window.location.href);
        ['auth', 'auth_error', 'email_verified'].forEach(p => url.searchParams.delete(p));
        const hash = url.hash.startsWith('#_=_') ? '' : url.hash; // "#_=_" lo agrega Facebook al volver
        return url.pathname + url.search + hash;
    }

    function oauth(provider, redirectPath) {
        let path = redirectPath || currentPath();
        // Se aceptan URLs completas del mismo sitio (código antiguo): solo se usa la ruta
        if (/^https?:\/\//i.test(path)) {
            const u = new URL(path);
            path = u.origin === window.location.origin ? u.pathname + u.search + u.hash : '/candelaria/';
        }
        window.location.href = API + '/oauth/' + provider + '?remember=1&redirect=' + encodeURIComponent(path);
    }

    async function signInWithGoogle(redirectPath) {
        oauth('google', redirectPath);
        return { error: null };
    }

    async function signInWithFacebook(redirectPath) {
        // Facebook solo funciona si el servicio tiene sus credenciales
        try {
            const health = await call('GET', '/health');
            if (!health.providers || !health.providers.facebook) {
                return { error: new Error('El inicio con Facebook todavía no está disponible. Usa Google o tu correo.') };
            }
        } catch (e) {
            return { error: e };
        }
        oauth('facebook', redirectPath);
        return { error: null };
    }

    async function signInWithEmail(email, password, remember = true) {
        try {
            const data = await call('POST', '/login', { email, password, remember: !!remember });
            return { user: setUser(data.user), error: null };
        } catch (e) {
            return { user: null, error: e };
        }
    }

    async function signUpWithEmail(name, email, password) {
        try {
            const data = await call('POST', '/register', { name, email, password });
            return { user: setUser(data.user), error: null };
        } catch (e) {
            return { user: null, error: e };
        }
    }

    async function signOut() {
        try {
            await call('POST', '/logout', {});
        } catch (e) {
            console.warn('[Auth] logout:', e.message);
        }
        setUser(null);
        return { error: null };
    }

    /** updates: { name?, picture? } */
    async function updateProfile(updates) {
        try {
            const data = await call('PATCH', '/me', updates);
            return { user: setUser(data.user), error: null };
        } catch (e) {
            return { user: null, error: e };
        }
    }

    /** Sube una foto de perfil (archivo de un <input type="file">). */
    async function uploadPicture(file) {
        try {
            const fd = new FormData();
            fd.append('foto', file);
            const r = await fetch(API + '/me/picture', { method: 'POST', credentials: 'same-origin', body: fd });
            const data = await r.json().catch(() => ({}));
            if (!r.ok || !data.success) throw new Error(data.error || ('Error ' + r.status));
            return { user: setUser(data.user), error: null };
        } catch (e) {
            return { user: null, error: e };
        }
    }

    async function forgotPassword(email) {
        try {
            await call('POST', '/password/forgot', { email });
            return { error: null };
        } catch (e) {
            return { error: e };
        }
    }

    async function resetPassword(token, password) {
        try {
            await call('POST', '/password/reset', { token, password });
            return { error: null };
        } catch (e) {
            return { error: e };
        }
    }

    // ---------- Mensajes al volver de Google/Facebook o del enlace del correo ----------
    const OAUTH_ERRORS = {
        oauth_cancelled: 'Cancelaste el inicio de sesión.',
        invalid_state: 'El inicio de sesión tardó demasiado. Vuelve a intentarlo.',
        account_disabled: 'Esta cuenta está desactivada.',
        provider_error: 'No se pudo completar el inicio de sesión. Intenta de nuevo.',
        provider_not_configured: 'Ese método de inicio de sesión no está disponible.'
    };

    function readReturnParams() {
        // Por si quedó una URL antigua como "/candelaria/#_=_?auth=ok": se lee igual
        let search = window.location.search;
        if (window.location.hash.startsWith('#_=_')) {
            search = search || window.location.hash.slice(4);
        }
        const params = new URLSearchParams(search);
        let notice = null;
        if (params.get('auth') === 'ok') {
            notice = { type: 'success', text: '¡Sesión iniciada!' };
        } else if (params.has('auth_error')) {
            const code = params.get('auth_error');
            notice = { type: 'error', text: OAUTH_ERRORS[code] || 'No se pudo iniciar sesión. Intenta de nuevo.' };
        } else if (params.get('email_verified') === '1') {
            notice = { type: 'success', text: '¡Tu correo quedó verificado!' };
        }
        if (notice || window.location.hash.startsWith('#_=_')) {
            const url = new URL(currentPath(), window.location.origin);
            if (url.hash.startsWith('#_=_')) url.hash = '';
            window.history.replaceState(null, '', url.pathname + url.search + url.hash); // limpia la URL
        }
        return notice;
    }

    const notice = readReturnParams();
    if (notice) {
        const show = () => {
            if (typeof window.showToast === 'function') window.showToast(notice.text, notice.type);
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
        else setTimeout(show, 0);
    }

    const ready = fetchMe();

    window.AuthCore = {
        API,
        ready,
        get user() { return currentUser; },
        getCurrentUser: async () => { await ready; return { user: currentUser, error: null }; },
        isAuthenticated: () => currentUser !== null,
        refresh: fetchMe,
        signInWithGoogle,
        signInWithFacebook,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        updateProfile,
        uploadPicture,
        forgotPassword,
        resetPassword
    };
})(window);
