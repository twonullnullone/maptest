// Подключать ПОСЛЕ fonar.js. Сам fonar.js менять не нужно.
(() => {
    "use strict";

    const CFG = {
        lng: 69.582657,       // те же координаты, что в fonar.js
        lat: 42.324189,
        showRadius: 60,       // м: user ближе этого, появляется фонарь (Infinity = только по зуму)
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
})();