// Подключать ПОСЛЕ fonar.js. Сам fonar.js менять не нужно.
/*(() => {
    "use strict";

    const CFG = {
        lng: 69.582657,       // те же координаты, что в fonar.js
        lat: 42.324189,
        showRadius: 1000,       // м: user ближе этого, появляется фонарь (Infinity = только по зуму)
        hideRadius: 75,       // м: дальше этого, возвращается маркер (запас против мигания)
        minZoom: 16,          // с какого зума разрешён фонарь
        markerRadius: 25,     // м: какие .marker считать «маркером фонаря»
        gap: 14,              // px: зазор между фонарём и user-marker
        speed: 8              // плавность отъезда и возврата (больше = быстрее)
    };

    const map = window.map;
    if (!map) {
        console.error("FONAR-INTERACT: window.map не найден");
        return;
    }

    const style = document.createElement("style");
    style.textContent = `
        .marker-pill {
            transition: scale .35s cubic-bezier(.5,-.5,.7,1), opacity .35s;
        }
        .marker.is-replaced { pointer-events: none !important; }
        .marker.is-replaced .marker-pill { scale: 0; opacity: 0; }

        .fonar-3d-marker .fonar-scene {
            transform-origin: 50% 100%;
            scale: 0;
            opacity: 0;
            visibility: hidden;
            transition: scale .35s ease-in, opacity .35s, visibility 0s .35s;
        }
        .fonar-3d-marker.is-visible .fonar-scene {
            scale: 1;
            opacity: 1;
            visibility: visible;
            transition: scale .55s cubic-bezier(.2,1.5,.4,1) .15s,
                        opacity .3s .15s, visibility 0s;
        }
    `;
    document.head.appendChild(style);

    const target = new window.maplibregl.LngLat(CFG.lng, CFG.lat);
    // только «твёрдые» части: свечение и конус света не считаются препятствием
    const PARTS = ".fonar-mast-face, .fonar-led-body, .fonar-cab-face, .fonar-base-face, .fonar-arm";

    let near = false;
    let shift = 0;   // текущий сдвиг фонаря, px
    let side = 0;    // -1 влево, 1 вправо
    let last = performance.now();

    // расстояние в метрах от центра DOM-элемента до фонаря
    function metersTo(el, box) {
        const r = el.getBoundingClientRect();
        return map.unproject([
            r.left + r.width / 2 - box.left,
            r.top + r.height / 2 - box.top
        ]).distanceTo(target);
    }

    // на сколько пикселей нужно отодвинуть фонарь от user-marker
    function wantedShift(lamp, user) {
        const u = user.getBoundingClientRect();
        let hit = false;
        let left = 0;
        let right = 0;

        lamp.querySelectorAll(PARTS).forEach((part) => {
            const r = part.getBoundingClientRect();
            if (!r.width || !r.height) return;
            if (r.bottom < u.top - CFG.gap || r.top > u.bottom + CFG.gap) return;

            // позиция части на «родном» месте, без текущего сдвига
            const l = r.left - shift;
            const rr = r.right - shift;

            if (l < u.right + CFG.gap && rr > u.left - CFG.gap) hit = true;
            left = Math.min(left, u.left - CFG.gap - rr);
            right = Math.max(right, u.right + CFG.gap - l);
        });

        if (!hit) {
            side = 0;   // место свободно, возвращаемся
            return 0;
        }

        // сторону меняем, только если другая заметно ближе (чтобы не дёргался)
        if (!side) side = -left < right ? -1 : 1;
        else if (side === -1 && right < -left - 40) side = 1;
        else if (side === 1 && -left < right - 40) side = -1;

        return side === -1 ? left : right;
    }

    function tick(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        const lamp = document.querySelector(".fonar-3d-marker");
        const user = document.querySelector(".user-marker");
        const box = map.getContainer().getBoundingClientRect();

        const radius = near ? CFG.hideRadius : CFG.showRadius;
        const userClose = radius === Infinity || (!!user && metersTo(user, box) < radius);
        near = !!lamp && map.getZoom() >= CFG.minZoom && userClose;

        document.querySelectorAll(".marker").forEach((m) => {
            const replaced = near && metersTo(m, box) < CFG.markerRadius;
            m.classList.toggle("is-replaced", replaced);
        });

        if (lamp) {
            lamp.classList.toggle("is-visible", near);
            const goal = near && user ? wantedShift(lamp, user) : 0;
            shift += (goal - shift) * (1 - Math.exp(-CFG.speed * dt));
            if (Math.abs(goal - shift) < 0.3) shift = goal;
            lamp.querySelector(".fonar-scene").style.translate = shift + "px 0";
        }

        if (user) user.style.zIndex = "5"; // user всегда поверх фонаря

        requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
})();*/
























/*
// Подключать ПОСЛЕ fonar.js. Сам fonar.js менять не нужно.
(() => {
    "use strict";

    const CFG = {
        lng: 69.582657,       // те же координаты, что в fonar.js
        lat: 42.324189,
        showRadius: Infinity, // Infinity = только по зуму; число = user должен быть ближе (м)
        hideRadius: Infinity, // м: дальше этого возвращается маркер (чуть больше showRadius)
        minZoom: 16,          // с какого зума разрешён фонарь
        markerRadius: 80,     // м: ближайший .marker в этом радиусе заменяется фонарём
        debug: true,          // строка диагностики; после проверки поставьте false
        gap: 14,              // px: зазор между фонарём и user-marker
        speed: 8              // плавность отъезда и возврата (больше = быстрее)
    };

    let map = null;

    const badge = document.createElement("div");
    badge.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;" +
        "background:#000;color:#fff;font:12px monospace;padding:6px 8px;" +
        "white-space:pre;pointer-events:none";
    if (CFG.debug) document.body.appendChild(badge);
    badge.textContent = "fonar-interact: жду window.map и maplibregl";

    const style = document.createElement("style");
    style.textContent = `
        .marker-pill {
            transition: scale .35s cubic-bezier(.5,-.5,.7,1), opacity .35s;
        }
        .marker.is-replaced { pointer-events: none !important; }
        .marker.is-replaced .marker-pill { scale: 0; opacity: 0; }

        .fonar-3d-marker .fonar-scene {
            transform-origin: 50% 100%;
            scale: 0;
            opacity: 0;
            visibility: hidden;
            transition: scale .35s ease-in, opacity .35s, visibility 0s .35s;
        }
        .fonar-3d-marker.is-visible .fonar-scene {
            scale: 1;
            opacity: 1;
            visibility: visible;
            transition: scale .55s cubic-bezier(.2,1.5,.4,1) .15s,
                        opacity .3s .15s, visibility 0s;
        }
    `;
    document.head.appendChild(style);

    let target = null;
    // только «твёрдые» части: свечение и конус света не считаются препятствием
    const PARTS = ".fonar-mast-face, .fonar-led-body, .fonar-cab-face, .fonar-base-face, .fonar-arm";

    let near = false;
    let shift = 0;   // текущий сдвиг фонаря, px
    let side = 0;    // -1 влево, 1 вправо
    let last = performance.now();

    // расстояние в метрах от центра DOM-элемента до фонаря
    function metersTo(el, box) {
        const r = el.getBoundingClientRect();
        return map.unproject([
            r.left + r.width / 2 - box.left,
            r.top + r.height / 2 - box.top
        ]).distanceTo(target);
    }

    // на сколько пикселей нужно отодвинуть фонарь от user-marker
    function wantedShift(lamp, user) {
        const u = user.getBoundingClientRect();
        let hit = false;
        let left = 0;
        let right = 0;

        lamp.querySelectorAll(PARTS).forEach((part) => {
            const r = part.getBoundingClientRect();
            if (!r.width || !r.height) return;
            if (r.bottom < u.top - CFG.gap || r.top > u.bottom + CFG.gap) return;

            // позиция части на «родном» месте, без текущего сдвига
            const l = r.left - shift;
            const rr = r.right - shift;

            if (l < u.right + CFG.gap && rr > u.left - CFG.gap) hit = true;
            left = Math.min(left, u.left - CFG.gap - rr);
            right = Math.max(right, u.right + CFG.gap - l);
        });

        if (!hit) {
            side = 0;   // место свободно, возвращаемся
            return 0;
        }

        // сторону меняем, только если другая заметно ближе (чтобы не дёргался)
        if (!side) side = -left < right ? -1 : 1;
        else if (side === -1 && right < -left - 40) side = 1;
        else if (side === 1 && -left < right - 40) side = -1;

        return side === -1 ? left : right;
    }

    function tick(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        const lamp = document.querySelector(".fonar-3d-marker");
        const user = document.querySelector(".user-marker");
        const box = map.getContainer().getBoundingClientRect();

        const radius = near ? CFG.hideRadius : CFG.showRadius;
        const userClose = radius === Infinity || (!!user && metersTo(user, box) < radius);
        near = !!lamp && map.getZoom() >= CFG.minZoom && userClose;

        let nearest = null;
        let best = Infinity;
        const markers = document.querySelectorAll(".marker");
        markers.forEach((m) => {
            const d = metersTo(m, box);
            if (d < best) { best = d; nearest = m; }
        });
        markers.forEach((m) => {
            m.classList.toggle("is-replaced",
                near && m === nearest && best < CFG.markerRadius);
        });

        if (CFG.debug) {
            badge.textContent =
                "зум: " + map.getZoom().toFixed(1) + " (нужно " + CFG.minZoom + ")\n" +
                "фонарь (fonar.js): " + (lamp ? "есть" : "НЕТ") + "\n" +
                "user-marker: " + (user ? Math.round(metersTo(user, box)) + " м" : "НЕТ") + "\n" +
                ".marker: " + markers.length + ", ближайший: " +
                (nearest ? Math.round(best) + " м" : "нет") + "\n" +
                ".marker-pill: " + document.querySelectorAll(".marker-pill").length;
        }

        if (lamp) {
            lamp.classList.toggle("is-visible", near);
            const goal = near && user ? wantedShift(lamp, user) : 0;
            shift += (goal - shift) * (1 - Math.exp(-CFG.speed * dt));
            if (Math.abs(goal - shift) < 0.3) shift = goal;
            lamp.querySelector(".fonar-scene").style.translate = shift + "px 0";
        }

        if (user) user.style.zIndex = "5"; // user всегда поверх фонаря

        requestAnimationFrame(tick);
    }

    // ждём, пока карта появится
    (function start() {
        if (!window.map || !window.maplibregl) {
            setTimeout(start, 200);
            return;
        }
        map = window.map;
        target = new window.maplibregl.LngLat(CFG.lng, CFG.lat);
        last = performance.now();
        requestAnimationFrame(tick);
    })();
})();*/













/*

// Подключать ПОСЛЕ fonar.js. Сам fonar.js менять не нужно.
(() => {
    "use strict";

    const CFG = {
        lng: 69.582657,       // те же координаты, что в fonar.js
        lat: 42.324189,
        showRadius: Infinity, // Infinity = только по зуму; число = user должен быть ближе (м)
        hideRadius: Infinity, // м: дальше этого возвращается маркер (чуть больше showRadius)
        minZoom: 16,          // с какого зума разрешён фонарь
        markerRadius: 80,     // м: ближайший .marker в этом радиусе заменяется фонарём
        debug: true,          // строка диагностики; после проверки поставьте false
        gap: 14,              // px: зазор между фонарём и user-marker
        speed: 8              // плавность отъезда и возврата (больше = быстрее)
    };

    let map = null;

    const badge = document.createElement("div");
    badge.style.cssText = "position:fixed;left:8px;top:8px;z-index:99999;" +
        "background:#000;color:#fff;font:12px monospace;padding:6px 8px;" +
        "white-space:pre;pointer-events:none";
    if (CFG.debug) document.body.appendChild(badge);
    badge.textContent = "fonar-interact: жду window.map и maplibregl";

    const style = document.createElement("style");
    style.textContent = `
        .marker-pill {
            transition: scale .35s cubic-bezier(.5,-.5,.7,1), opacity .35s;
        }
        .marker { transition: opacity .35s; }
        .marker.is-replaced { pointer-events: none !important; opacity: 0 !important; }
        .marker.is-replaced .marker-pill { scale: 0; opacity: 0; }

        .fonar-3d-marker .fonar-scene {
            transform-origin: 50% 100%;
            scale: 0;
            opacity: 0;
            visibility: hidden;
            transition: scale .35s ease-in, opacity .35s, visibility 0s .35s;
        }
        .fonar-3d-marker.is-visible .fonar-scene {
            scale: 1;
            opacity: 1;
            visibility: visible;
            transition: scale .55s cubic-bezier(.2,1.5,.4,1) .15s,
                        opacity .3s .15s, visibility 0s;
        }
    `;
    document.head.appendChild(style);

    let target = null;
    // только «твёрдые» части: свечение и конус света не считаются препятствием
    const PARTS = ".fonar-mast-face, .fonar-led-body, .fonar-cab-face, .fonar-base-face, .fonar-arm";

    let near = false;
    let shift = 0;   // текущий сдвиг фонаря, px
    let side = 0;    // -1 влево, 1 вправо
    let last = performance.now();

    // расстояние в метрах от центра DOM-элемента до фонаря
    function metersTo(el, box) {
        const r = el.getBoundingClientRect();
        return map.unproject([
            r.left + r.width / 2 - box.left,
            r.top + r.height / 2 - box.top
        ]).distanceTo(target);
    }

    // на сколько пикселей нужно отодвинуть фонарь от user-marker
    function wantedShift(lamp, user) {
        const u = user.getBoundingClientRect();
        let hit = false;
        let left = 0;
        let right = 0;

        lamp.querySelectorAll(PARTS).forEach((part) => {
            const r = part.getBoundingClientRect();
            if (!r.width || !r.height) return;
            if (r.bottom < u.top - CFG.gap || r.top > u.bottom + CFG.gap) return;

            // позиция части на «родном» месте, без текущего сдвига
            const l = r.left - shift;
            const rr = r.right - shift;

            if (l < u.right + CFG.gap && rr > u.left - CFG.gap) hit = true;
            left = Math.min(left, u.left - CFG.gap - rr);
            right = Math.max(right, u.right + CFG.gap - l);
        });

        if (!hit) {
            side = 0;   // место свободно, возвращаемся
            return 0;
        }

        // сторону меняем, только если другая заметно ближе (чтобы не дёргался)
        if (!side) side = -left < right ? -1 : 1;
        else if (side === -1 && right < -left - 40) side = 1;
        else if (side === 1 && -left < right - 40) side = -1;

        return side === -1 ? left : right;
    }

    // если у маркера ещё нет .marker-pill, создаём его сами
    function wrapMarker(m) {
        if (m.querySelector(".marker-pill")) return;
        const pill = document.createElement("div");
        pill.className = "marker-pill";
        while (m.firstChild) pill.appendChild(m.firstChild);
        ["padding", "background", "border-radius", "border", "color", "font-size",
         "font-weight", "text-align", "display", "align-items", "justify-content",
         "box-shadow", "cursor"].forEach((name) => {
            const value = m.style.getPropertyValue(name);
            if (!value) return;
            pill.style.setProperty(name, value);
            m.style.removeProperty(name);
        });
        m.appendChild(pill);
    }

    // координаты центра маркера, чтобы вписать их в FONAR
    function coordsOf(el, box) {
        const r = el.getBoundingClientRect();
        const p = map.unproject([
            r.left + r.width / 2 - box.left,
            r.top + r.height / 2 - box.top
        ]);
        return "lng: " + p.lng.toFixed(6) + ",\nlat: " + p.lat.toFixed(6);
    }

    function tick(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        const lamp = document.querySelector(".fonar-3d-marker");
        const user = document.querySelector(".user-marker");
        const box = map.getContainer().getBoundingClientRect();

        const radius = near ? CFG.hideRadius : CFG.showRadius;
        const userClose = radius === Infinity || (!!user && metersTo(user, box) < radius);
        near = !!lamp && map.getZoom() >= CFG.minZoom && userClose;

        let nearest = null;
        let best = Infinity;
        const markers = document.querySelectorAll(".marker");
        markers.forEach((m) => {
            wrapMarker(m);
            const d = metersTo(m, box);
            if (d < best) { best = d; nearest = m; }
        });
        markers.forEach((m) => {
            m.classList.toggle("is-replaced",
                near && m === nearest && best < CFG.markerRadius);
        });

        if (CFG.debug) {
            badge.textContent =
                "зум: " + map.getZoom().toFixed(1) + " (нужно " + CFG.minZoom + ")\n" +
                "фонарь (fonar.js): " + (lamp ? "есть" : "НЕТ") + "\n" +
                "user-marker: " + (user ? Math.round(metersTo(user, box)) + " м" : "НЕТ") + "\n" +
                ".marker: " + markers.length + ", ближайший: " +
                (nearest ? Math.round(best) + " м" : "нет") + "\n" +
                ".marker-pill: " + document.querySelectorAll(".marker-pill").length +
                (nearest ? "\nкоординаты маркера:\n" + coordsOf(nearest, box) : "");
        }

        if (lamp) {
            lamp.classList.toggle("is-visible", near);
            const goal = near && user ? wantedShift(lamp, user) : 0;
            shift += (goal - shift) * (1 - Math.exp(-CFG.speed * dt));
            if (Math.abs(goal - shift) < 0.3) shift = goal;
            lamp.querySelector(".fonar-scene").style.translate = shift + "px 0";
        }

        if (user) user.style.zIndex = "5"; // user всегда поверх фонаря

        requestAnimationFrame(tick);
    }

    // ждём, пока карта появится
    (function start() {
        if (!window.map || !window.maplibregl) {
            setTimeout(start, 200);
            return;
        }
        map = window.map;
        target = new window.maplibregl.LngLat(CFG.lng, CFG.lat);
        last = performance.now();
        requestAnimationFrame(tick);
    })();
})();*/

// Подключать ПОСЛЕ fonar.js. В fonar.js нужна строка: window.fonarMarker = fonarMarker;
(() => {
    "use strict";

    const CFG = {
        name: "OVN 289",      // текст маркера, вместо которого встаёт фонарь
        minZoom: 16,          // с какого зума показывать фонарь
        gap: 14,              // px: зазор между фонарём и user-marker
        speed: 8,             // плавность отъезда и возврата
        debug: true           // строка диагностики; после проверки поставьте false
    };

    let map = null;

    const badge = document.createElement("div");
    badge.style.cssText = "position:fixed;left:8px;top:8px;z-index:99999;" +
        "background:#000;color:#fff;font:12px monospace;padding:6px 8px;" +
        "white-space:pre;pointer-events:none";
    if (CFG.debug) document.body.appendChild(badge);
    badge.textContent = "fonar-interact: жду window.map и maplibregl";

    const style = document.createElement("style");
    style.textContent = `
        .marker-pill {
            transition: scale .35s cubic-bezier(.5,-.5,.7,1), opacity .35s;
        }
        .marker { transition: opacity .35s; }
        .marker.is-replaced { pointer-events: none !important; opacity: 0 !important; }
        .marker.is-replaced .marker-pill { scale: 0; opacity: 0; }

        .fonar-3d-marker .fonar-scene {
            transform-origin: 50% 100%;
            scale: 0;
            opacity: 0;
            visibility: hidden;
            transition: scale .35s ease-in, opacity .35s, visibility 0s .35s;
        }
        .fonar-3d-marker.is-visible .fonar-scene {
            scale: 1;
            opacity: 1;
            visibility: visible;
            transition: scale .55s cubic-bezier(.2,1.5,.4,1) .15s,
                        opacity .3s .15s, visibility 0s;
        }
    `;
    document.head.appendChild(style);

    let pin = null;      // маркер с нужным названием
    let spot = null;     // его координаты
    // только «твёрдые» части: свечение и конус света не считаются препятствием
    const PARTS = ".fonar-mast-face, .fonar-led-body, .fonar-cab-face, .fonar-base-face, .fonar-arm";

    let shift = 0;   // текущий сдвиг фонаря, px
    let side = 0;    // -1 влево, 1 вправо
    let last = performance.now();

    // на сколько пикселей нужно отодвинуть фонарь от user-marker
    function wantedShift(lamp, user) {
        const u = user.getBoundingClientRect();
        let hit = false;
        let left = 0;
        let right = 0;

        lamp.querySelectorAll(PARTS).forEach((part) => {
            const r = part.getBoundingClientRect();
            if (!r.width || !r.height) return;
            if (r.bottom < u.top - CFG.gap || r.top > u.bottom + CFG.gap) return;

            // позиция части на «родном» месте, без текущего сдвига
            const l = r.left - shift;
            const rr = r.right - shift;

            if (l < u.right + CFG.gap && rr > u.left - CFG.gap) hit = true;
            left = Math.min(left, u.left - CFG.gap - rr);
            right = Math.max(right, u.right + CFG.gap - l);
        });

        if (!hit) {
            side = 0;   // место свободно, возвращаемся
            return 0;
        }

        // сторону меняем, только если другая заметно ближе (чтобы не дёргался)
        if (!side) side = -left < right ? -1 : 1;
        else if (side === -1 && right < -left - 40) side = 1;
        else if (side === 1 && -left < right - 40) side = -1;

        return side === -1 ? left : right;
    }

    // если у маркера ещё нет .marker-pill, создаём его сами
    function wrapMarker(m) {
        if (m.querySelector(".marker-pill")) return;
        const pill = document.createElement("div");
        pill.className = "marker-pill";
        while (m.firstChild) pill.appendChild(m.firstChild);
        ["padding", "background", "border-radius", "border", "color", "font-size",
         "font-weight", "text-align", "display", "align-items", "justify-content",
         "box-shadow", "cursor"].forEach((name) => {
            const value = m.style.getPropertyValue(name);
            if (!value) return;
            pill.style.setProperty(name, value);
            m.style.removeProperty(name);
        });
        m.appendChild(pill);
    }

    function findPin() {
        if (pin && pin.isConnected) return;
        pin = Array.from(document.querySelectorAll(".marker"))
            .find((m) => m.textContent.trim() === CFG.name) || null;
        if (pin) wrapMarker(pin);
    }

    // координаты берём один раз, когда маркер виден и карта не движется
    function readSpot() {
        if (spot || !pin || map.isMoving()) return;
        const box = map.getContainer().getBoundingClientRect();
        const r = pin.getBoundingClientRect();
        const x = r.left + r.width / 2 - box.left;
        const y = r.top + r.height / 2 - box.top;
        if (r.width && x > 0 && x < box.width && y > 0 && y < box.height) {
            spot = map.unproject([x, y]);
        }
    }

    function tick(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        const lamp = document.querySelector(".fonar-3d-marker");
        const user = document.querySelector(".user-marker");

        findPin();
        readSpot();

        // переносим фонарь на место маркера
        if (spot && window.fonarMarker) {
            window.fonarMarker.setLngLat(spot);
            const label = lamp && lamp.querySelector(".fonar-cab-label");
            if (label && label.textContent !== CFG.name) label.textContent = CFG.name;
        }

        const near = !!(lamp && spot && window.fonarMarker) && map.getZoom() >= CFG.minZoom;
        if (pin) pin.classList.toggle("is-replaced", near);

        if (CFG.debug) {
            badge.textContent =
                "зум: " + map.getZoom().toFixed(1) + " (нужно " + CFG.minZoom + ")\n" +
                "фонарь (fonar.js): " + (lamp ? "есть" : "НЕТ") + "\n" +
                "window.fonarMarker: " + (window.fonarMarker ? "есть" : "НЕТ") + "\n" +
                "маркер " + CFG.name + ": " + (pin ? "найден" : "НЕТ") + "\n" +
                "место: " + (spot ? "определено" : "НЕТ");
        }

        if (lamp) {
            lamp.classList.toggle("is-visible", near);
            const goal = near && user ? wantedShift(lamp, user) : 0;
            shift += (goal - shift) * (1 - Math.exp(-CFG.speed * dt));
            if (Math.abs(goal - shift) < 0.3) shift = goal;
            lamp.querySelector(".fonar-scene").style.translate = shift + "px 0";
        }

        if (user) user.style.zIndex = "5"; // user всегда поверх фонаря

        requestAnimationFrame(tick);
    }

    // ждём, пока карта появится
    (function start() {
        if (!window.map || !window.maplibregl) {
            setTimeout(start, 200);
            return;
        }
        map = window.map;
        last = performance.now();
        requestAnimationFrame(tick);
    })();
})();