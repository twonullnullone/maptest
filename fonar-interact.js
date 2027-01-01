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

// Подключать ПОСЛЕ fonar.js. Менять fonar.js не нужно.





























/*
(() => {
    "use strict";

    const CFG = {
        radius: 40,       // м: маркер «рядом» с user-marker
        keep: 15,         // м: запас, чтобы выбор не прыгал из-за GPS
        minZoom: 16,      // с этого зума вместо маркера стоит фонарь
        gap: 10,          // px: зазор до user-marker
        speed: 8,         // плавность отъезда и возврата
        debug: true       // строка диагностики; после проверки поставьте false
    };
    // только «твёрдые» части фонаря, без свечения
    const PARTS = ".fonar-mast-face, .fonar-led-body, .fonar-cab-face, .fonar-base-face, .fonar-arm";

    let map, holder, lampMarker;
    let pin = null, spot = null, meters = null;
    let shift = 0, side = 0, last = 0, lastSearch = 0;

    const style = document.createElement("style");
    style.textContent = `
        .marker-pill { transition: scale .35s cubic-bezier(.5,-.5,.7,1), opacity .35s; }
        .marker.is-replaced { pointer-events: none !important; }
        .marker.is-replaced .marker-pill { scale: 1; opacity: 1; }
        .fonar-3d-marker .fonar-scene {
            transform-origin: 50% 100%; scale: 1; opacity: 1; 
            transition: scale .35s ease-in, opacity .35s, visibility 0s .35s;
        }
        .fonar-holder.is-visible .fonar-scene {
            scale: 1; opacity: 1; visibility: visible;
            transition: scale .55s cubic-bezier(.2,1.5,.4,1) .15s, opacity .3s .15s, visibility 0s;
        }
    `;
    document.head.appendChild(style);

    const badge = document.createElement("div");
    badge.style.cssText = "position:fixed;left:8px;top:8px;z-index:99999;background:#000;" +
        "color:#fff;font:12px monospace;padding:6px 8px;white-space:pre;pointer-events:none";

    // координаты центра элемента; null, если он за экраном
    function lngLatOf(el, box) {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2 - box.left;
        const y = r.top + r.height / 2 - box.top;
        if (!r.width || x < 0 || y < 0 || x > box.width || y > box.height) return null;
        return map.unproject([x, y]);
    }

    // переносим оформление маркера на вложенный элемент, чтобы его анимировать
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

    // ближайший к user-marker маркер
    function findPin(user) {
        const box = map.getContainer().getBoundingClientRect();
        const me = user && lngLatOf(user, box);
        if (!me) return;                     // user за экраном: оставляем прежний выбор

        let best = null, bestSpot = null, bestD = Infinity, currentD = Infinity;
       document.querySelectorAll(".marker:not(.user-marker):not(.fonar-holder)").forEach((m) => {
            const p = lngLatOf(m, box);
            if (!p) return;
            const d = me.distanceTo(p);
            if (m === pin) currentD = d;
            if (d < bestD) { best = m; bestSpot = p; bestD = d; }
        });

        meters = best ? Math.round(bestD) : null;
        if (currentD < CFG.radius + CFG.keep && currentD - bestD < CFG.keep) return;

        const next = bestD < CFG.radius ? best : null;
        if (next === pin) return;
        if (pin) {
            pin.classList.remove("is-replaced");
            const old = pin.querySelector(".marker-pill");
            if (old) old.style.translate = "";
        }
        pin = next;
        spot = next ? bestSpot : null;
        shift = 0;
        side = 0;
        if (pin) wrapMarker(pin);
    }

    // забираем 3D-сцену из fonar.js в свой маркер, который можно переносить
  function takeLamp() {
    const original = document.querySelector(
        ".fonar-3d-marker:not(.fonar-holder) .fonar-scene"
    );

    if (!original) return;

    const source = original.parentElement;

    // Сохраняем параметры исходной 3D-сцены
    const computed = getComputedStyle(source);

    holder.style.setProperty(
        "--fonar-perspective",
        computed.getPropertyValue("--fonar-perspective")
    );

    holder.style.perspective = computed.perspective;
    holder.style.transformStyle = "preserve-3d";

    // Переносим сцену без изменения её CSS
    holder.replaceChildren(original);
}

    function wantedShift(parts, user) {
        const rects = [user, ...user.querySelectorAll("*")]
            .map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
        if (!rects.length) return 0;
        const u = {
            left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)),
            top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom))
        };

        let hit = false, left = 0, right = 0;
        parts.forEach((part) => {
            const r = part.getBoundingClientRect();
            if (!r.width || r.bottom < u.top - CFG.gap || r.top > u.bottom + CFG.gap) return;
            const a = r.left - shift, b = r.right - shift;   // место без сдвига
            if (a < u.right + CFG.gap && b > u.left - CFG.gap) hit = true;
            left = Math.min(left, u.left - CFG.gap - b);
            right = Math.max(right, u.right + CFG.gap - a);
        });

        if (!hit) { side = 0; return 0; }
        if (!side) side = -left < right ? -1 : 1;
        return side < 0 ? left : right;
    }

    function tick(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const user = document.querySelector(".user-marker");

        takeLamp();
        if (pin && !pin.isConnected) { pin = null; spot = null; }
        if (!map.isMoving() && now - lastSearch > 300) {
            lastSearch = now;
            findPin(user);
        }

        const lamp = !!holder.querySelector(".fonar-scene");
        const near = !!(pin && spot && lamp) && map.getZoom() >= CFG.minZoom;

        if (spot) {
            lampMarker.setLngLat(spot);
            const label = holder.querySelector(".fonar-cab-label");
            const name = pin.textContent.trim();
            if (label && label.textContent.trim() !== name) label.textContent = name;
        }
        holder.classList.toggle("is-visible", near);
        if (pin) pin.classList.toggle("is-replaced", near);

        // отъезжает то, что сейчас видно: фонарь или сам маркер
        if (pin) {
            const pill = pin.querySelector(".marker-pill");
            const parts = near ? holder.querySelectorAll(PARTS) : [pill];
            const goal = user ? wantedShift(parts, user) : 0;
            shift += (goal - shift) * (1 - Math.exp(-CFG.speed * dt));
            if (Math.abs(goal - shift) < 0.3) shift = goal;
            const move = shift + "px 0";
            pill.style.translate = near ? "" : move;
            const scene = holder.querySelector(".fonar-scene");
            if (scene) scene.style.translate = near ? move : "";
        }

        if (user) user.style.zIndex = "5";

        if (CFG.debug) {
            badge.textContent =
                "зум: " + map.getZoom().toFixed(1) + " (фонарь с " + CFG.minZoom + ")\n" +
                "фонарь: " + (lamp ? "есть" : "НЕТ") + "\n" +
                "до маркера: " + (meters === null ? "нет" : meters + " м") +
                " (нужно < " + CFG.radius + ")\n" +
                "выбран: " + (pin ? pin.textContent.trim() : "никто");
        }
        requestAnimationFrame(tick);
    }

    (function start() {
        if (!window.map || !window.maplibregl) {
            setTimeout(start, 200);
            return;
        }
        map = window.map;
        holder = document.createElement("div");
        holder.className = "fonar-3d-marker fonar-holder";
        lampMarker = new window.maplibregl.Marker({ element: holder, anchor: "bottom" })
            .setLngLat(map.getCenter())
            .addTo(map);
        if (CFG.debug) document.body.appendChild(badge);
        last = performance.now();
        requestAnimationFrame(tick);
    })();
})();*/



(() => {
    "use strict";

    const CFG = {
        radius: 40,       // м: маркер рядом с user-marker
        keep: 15,         // м: защита от переключения из-за GPS
        minZoom: 16,      // зум, с которого появляется фонарь
        gap: 10,          // px: расстояние до user-marker
        speed: 8,         // плавность перемещения
        debug: true
    };

    // Твёрдые части фонаря, без свечения
    const PARTS = [
        ".fonar-mast-face",
        ".fonar-led-body",
        ".fonar-cab-face",
        ".fonar-base-face",
        ".fonar-arm"
    ].join(",");

    let map;
    let holder;
    let lampMarker;

    let pin = null;
    let spot = null;
    let meters = null;

    let shift = 0;
    let side = 0;
    let last = 0;
    let lastSearch = 0;

    // =====================================================
    // CSS
    // =====================================================

    const style = document.createElement("style");

    style.textContent = `
        .marker-pill {
            transition:
                scale .35s cubic-bezier(.5,-.5,.7,1),
                opacity .35s;
        }

        .marker.is-replaced {
            pointer-events: none !important;
        }

        .marker.is-replaced .marker-pill {
            scale: 1;
            opacity: 1;
        }

        /* Исходная сцена фонаря скрыта до выбора точки */
        .fonar-3d-marker .fonar-scene {
            opacity: 0;
            visibility: hidden;
            transition:
                opacity .3s ease,
                visibility 0s .3s;
        }

        /* Показываем исходную 3D-сцену */
        .fonar-3d-marker.is-visible .fonar-scene {
            opacity: 1;
            visibility: visible;
            transition:
                opacity .3s ease,
                visibility 0s;
        }
    `;

    document.head.appendChild(style);

    // =====================================================
    // DEBUG
    // =====================================================

    const badge = document.createElement("div");

    badge.style.cssText =
        "position:fixed;left:8px;top:8px;z-index:99999;" +
        "background:#000;color:#fff;font:12px monospace;" +
        "padding:6px 8px;white-space:pre;pointer-events:none";

    // =====================================================
    // КООРДИНАТЫ HTML-МАРКЕРА
    // =====================================================

    function lngLatOf(el, box) {
        const r = el.getBoundingClientRect();

        const x = r.left + r.width / 2 - box.left;
        const y = r.top + r.height / 2 - box.top;

        if (
            !r.width ||
            x < 0 ||
            y < 0 ||
            x > box.width ||
            y > box.height
        ) {
            return null;
        }

        return map.unproject([x, y]);
    }

    // =====================================================
    // ОБЁРТКА ОБЫЧНОГО МАРКЕРА
    // =====================================================

    function wrapMarker(m) {
        if (m.querySelector(".marker-pill")) return;

        const pill = document.createElement("div");
        pill.className = "marker-pill";

        while (m.firstChild) {
            pill.appendChild(m.firstChild);
        }

        [
            "padding",
            "background",
            "border-radius",
            "border",
            "color",
            "font-size",
            "font-weight",
            "text-align",
            "display",
            "align-items",
            "justify-content",
            "box-shadow",
            "cursor"
        ].forEach((name) => {
            const value = m.style.getPropertyValue(name);

            if (!value) return;

            pill.style.setProperty(name, value);
            m.style.removeProperty(name);
        });

        m.appendChild(pill);
    }

    // =====================================================
    // ПОИСК БЛИЖАЙШЕЙ ТОЧКИ
    // =====================================================

    function findPin(user) {
        const box = map.getContainer().getBoundingClientRect();

        const me = user && lngLatOf(user, box);

        if (!me) return;

        let best = null;
        let bestSpot = null;

        let bestD = Infinity;
        let currentD = Infinity;

        document
            .querySelectorAll(
                ".marker:not(.user-marker):not(.fonar-holder)"
            )
            .forEach((m) => {
                const p = lngLatOf(m, box);

                if (!p) return;

                const d = me.distanceTo(p);

                if (m === pin) {
                    currentD = d;
                }

                if (d < bestD) {
                    best = m;
                    bestSpot = p;
                    bestD = d;
                }
            });

        meters = best ? Math.round(bestD) : null;

        // Не переключаем точку без необходимости
        if (
            currentD < CFG.radius + CFG.keep &&
            currentD - bestD < CFG.keep
        ) {
            return;
        }

        const next = bestD < CFG.radius ? best : null;

        if (next === pin) return;

        // Возвращаем старую точку
        if (pin) {
            pin.classList.remove("is-replaced");

            const old = pin.querySelector(".marker-pill");

            if (old) {
                old.style.translate = "";
            }
        }

        pin = next;
        spot = next ? bestSpot : null;

        shift = 0;
        side = 0;

        if (pin) {
            wrapMarker(pin);
        }
    }

    // =====================================================
    // РАСЧЁТ СМЕЩЕНИЯ ФОНАРЯ
    // =====================================================

    function wantedShift(parts, user) {
        if (!user) return 0;

        const rects = [
            user,
            ...user.querySelectorAll("*")
        ]
            .map((el) => el.getBoundingClientRect())
            .filter((r) => r.width && r.height);

        if (!rects.length) return 0;

        const u = {
            left: Math.min(...rects.map((r) => r.left)),
            right: Math.max(...rects.map((r) => r.right)),
            top: Math.min(...rects.map((r) => r.top)),
            bottom: Math.max(...rects.map((r) => r.bottom))
        };

        let hit = false;
        let left = 0;
        let right = 0;

        parts.forEach((part) => {
            const r = part.getBoundingClientRect();

            if (
                !r.width ||
                r.bottom < u.top - CFG.gap ||
                r.top > u.bottom + CFG.gap
            ) {
                return;
            }

            const a = r.left - shift;
            const b = r.right - shift;

            if (
                a < u.right + CFG.gap &&
                b > u.left - CFG.gap
            ) {
                hit = true;
            }

            left = Math.min(
                left,
                u.left - CFG.gap - b
            );

            right = Math.max(
                right,
                u.right + CFG.gap - a
            );
        });

        if (!hit) {
            side = 0;
            return 0;
        }

        if (!side) {
            side = -left < right ? -1 : 1;
        }

        return side < 0 ? left : right;
    }

    // =====================================================
    // ОСНОВНОЙ ЦИКЛ
    // =====================================================

    function tick(now) {
        const dt = Math.min(
            (now - last) / 1000,
            0.05
        );

        last = now;

        const user = document.querySelector(".user-marker");

        // Если выбранный маркер удалили
        if (pin && !pin.isConnected) {
            pin = null;
            spot = null;
        }

        // Ищем ближайшую точку
        if (
            !map.isMoving() &&
            now - lastSearch > 300
        ) {
            lastSearch = now;
            findPin(user);
        }

        // Проверяем наличие исходной 3D-сцены
        const lamp = !!holder.querySelector(".fonar-scene");

        // Условия отображения фонаря
        const near =
            !!(pin && spot && lamp) &&
            map.getZoom() >= CFG.minZoom;

        // Перемещаем ИСХОДНЫЙ фонарь на координаты точки
        if (spot) {
            lampMarker.setLngLat(spot);

            const label = holder.querySelector(
                ".fonar-cab-label"
            );

            const name = pin.textContent.trim();

            if (
                label &&
                label.textContent.trim() !== name
            ) {
                label.textContent = name;
            }
        }

        // Показываем / скрываем фонарь
        holder.classList.toggle("is-visible", near);

        // Скрываем исходный маркер, когда фонарь появился
        if (pin) {
            pin.classList.toggle("is-replaced", near);
        }

        // =================================================
        // СМЕЩЕНИЕ, ЧТОБЫ ФОНАРЬ НЕ ПЕРЕКРЫВАЛ USER-MARKER
        // =================================================

        if (pin) {
            const pill = pin.querySelector(".marker-pill");

            if (pill) {
                const parts = near
                    ? holder.querySelectorAll(PARTS)
                    : [pill];

                const goal = user
                    ? wantedShift(parts, user)
                    : 0;

                shift +=
                    (goal - shift) *
                    (1 - Math.exp(-CFG.speed * dt));

                if (Math.abs(goal - shift) < 0.3) {
                    shift = goal;
                }

                const move = shift + "px 0";

                // Обычная точка
                pill.style.translate = near
                    ? ""
                    : move;

                // Фонарь
                const scene = holder.querySelector(
                    ".fonar-scene"
                );

                if (scene) {
                    scene.style.translate = near
                        ? move
                        : "";
                }
            }
        }

        // User-marker всегда поверх
        if (user) {
            user.style.zIndex = "5";
        }

        // =================================================
        // ДИАГНОСТИКА
        // =================================================

        if (CFG.debug) {
            badge.textContent =
                "Зум: " +
                map.getZoom().toFixed(1) +
                " (фонарь с " + CFG.minZoom + ")\n" +

                "Фонарь: " +
                (lamp ? "есть" : "НЕТ") +
                "\n" +

                "До маркера: " +
                (meters === null ? "нет" : meters + " м") +
                " (нужно < " + CFG.radius + ")\n" +

                "Выбран: " +
                (pin ? pin.textContent.trim() : "никто");
        }

        requestAnimationFrame(tick);
    }

    // =====================================================
    // ЗАПУСК
    // =====================================================

    function start() {
        // Ждём, пока fonar.js создаст исходный маркер
        if (
            !window.map ||
            !window.maplibregl ||
            !window.fonarMarker ||
            !window.fonarElement
        ) {
            setTimeout(start, 200);
            return;
        }

        map = window.map;

        // Используем исходный HTML-элемент фонаря
        holder = window.fonarElement;

        // Используем исходный MapLibre Marker
        lampMarker = window.fonarMarker;

        // Помечаем исходный фонарь
        holder.classList.add("fonar-holder");

        // Скрываем до выбора ближайшей точки
        holder.classList.remove("is-visible");

        if (CFG.debug) {
            document.body.appendChild(badge);
        }

        last = performance.now();

        requestAnimationFrame(tick);
    }

    start();

})();
