
console.log("FONAR.JS: файл загружен");

(() => {
    "use strict";

    // =========================================
    // CONFIGURATION
    // =========================================

    const FONAR = {
        lng: 69.582657,
        lat: 42.324189,
        rotation: -24,
        scale: 0.6
    };

    const MARKER_CLASS = "fonar-3d-marker";
    const STYLE_ID = "fonar-3d-css-style";

    let fonarMarker = null;
    let fonarElement = null;
    let fonarWorld = null;

    // =========================================
    // CSS
    // =========================================

    function injectFonarCSS() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = STYLE_ID;

        style.textContent = `

        .${MARKER_CLASS} {
               width: 300px;
    height: 520px;
    overflow: visible;
    pointer-events: none;
        }

        .fonar-scene {
            position: absolute;
            inset: 0;
            perspective: var(--fonar-perspective, 1400px);
            overflow: visible;
            pointer-events: none;
        }

        .fonar-haze {
            position: absolute;
            inset: 0;
            background: radial-gradient(
                ellipse,
                rgba(255, 220, 150, .10),
                transparent 70%
            );
            pointer-events: none;
        }

      /*  .fonar-world {
            position: absolute;
            width: 300px;
            height: 520px;
            left: 50%;
            bottom: 0;

            transform-origin: 50% 100%;

            transform:
                translateX(-50%)
                scale(var(--fonar-scale, .6))
                rotateX(var(--fonar-rx, 12deg))
                rotateY(var(--fonar-ry, -24deg));

            transform-style: preserve-3d;
        }*/

            .fonar-world {
    position: absolute;
    width: 300px;
    height: 520px;
    left: 50%;
    bottom: 0;
    transform-style: preserve-3d;
    transform-origin: 50% 100%;
    transform:
        translateX(-50%)
        scale3d(var(--fonar-scale, .35), var(--fonar-scale, .35), var(--fonar-scale, .35))
        rotateX(var(--fonar-rx, -90deg))
        rotateY(var(--fonar-ry, -24deg));
}

        .fonar-ground {
            position: absolute;
            width: 460px;
            height: 460px;
            left: -80px;
            bottom: -20px;

            border-radius: 50%;

            background:
                radial-gradient(
                    ellipse,
                    rgba(255, 235, 185, .18),
                    rgba(255, 235, 185, .05) 45%,
                    transparent 72%
                );

            transform: rotateX(90deg) translateZ(-5px);
            transform-style: preserve-3d;
        }

        .fonar-light-pool {
            position: absolute;
            width: 330px;
            height: 250px;
            left: 65px;
            bottom: 0;

            background: radial-gradient(
                ellipse,
                rgba(255, 230, 170, .30),
                rgba(255, 220, 150, .10) 40%,
                transparent 72%
            );

            filter: blur(22px);
            transform: rotateX(90deg);
        }

        /* =====================================
           POLE
        ===================================== */

        .fonar-pole {
            position: absolute;
            width: 0;
            height: 0;
            left: 150px;
            bottom: 0;
            transform-style: preserve-3d;
        }

        .fonar-mast {
            position: absolute;
            width: 12px;
            height: 412px;
            left: -6px;
            bottom: 55px;

            transform-style: preserve-3d;
        }

        .fonar-mast-face {
            position: absolute;
            width: 12px;
            height: 412px;

            background: linear-gradient(
                90deg,
                #303943,
                #89929b 45%,
                #414a54
            );

            border: 1px solid rgba(255,255,255,.16);
            backface-visibility: hidden;
        }

        .fonar-mast-front {
            transform: translateZ(6px);
        }

        .fonar-mast-back {
            transform: rotateY(180deg) translateZ(6px);
            filter: brightness(.55);
        }

        .fonar-mast-left {
            width: 12px;
            transform: rotateY(-90deg) translateZ(6px);
            filter: brightness(.72);
        }

        .fonar-mast-right {
            width: 12px;
            transform: rotateY(90deg) translateZ(6px);
            filter: brightness(.85);
        }

        /* =====================================
           BASE
        ===================================== */

        .fonar-base {
            position: absolute;
            width: 36px;
            height: 40px;
            left: -18px;
            bottom: 0;
            transform-style: preserve-3d;
        }

        .fonar-base-face {
            position: absolute;
            background: linear-gradient(
                90deg,
                #343d47,
                #78828c,
                #343d47
            );
            border: 1px solid rgba(255,255,255,.15);
        }

        .fonar-base-front,
        .fonar-base-back {
            width: 36px;
            height: 40px;
        }

        .fonar-base-front {
            transform: translateZ(18px);
        }

        .fonar-base-back {
            transform: rotateY(180deg) translateZ(18px);
            filter: brightness(.6);
        }

        .fonar-base-left,
        .fonar-base-right {
            width: 36px;
            height: 40px;
        }

        .fonar-base-left {
            transform: rotateY(-90deg) translateZ(18px);
            filter: brightness(.7);
        }

        .fonar-base-right {
            transform: rotateY(90deg) translateZ(18px);
        }

        .fonar-base-top {
            position: absolute;
            width: 36px;
            height: 36px;
            background: #929ba4;
            transform: rotateX(90deg) translateZ(20px);
        }

        /* =====================================
           ARM
        ===================================== */

        .fonar-arm {
            position: absolute;
            width: 95px;
            height: 9px;
            left: -6px;
            bottom: 450px;

            border-radius: 8px;

            background: linear-gradient(
                180deg,
                #aeb7bf,
                #4d5863 55%,
                #252e37
            );

            transform-origin: 0 50%;
            transform: rotateZ(-8deg) rotateY(-12deg);

            box-shadow:
                0 2px 5px rgba(0,0,0,.45);
        }

        .fonar-arm::after {
            content: "";
            position: absolute;
            width: 30px;
            height: 8px;
            right: -5px;
            top: -2px;

            border-radius: 6px;

            background: linear-gradient(
                180deg,
                #c0c8ce,
                #4a5661
            );

            transform: rotateZ(-8deg);
        }

        /* =====================================
           LED LAMP
        ===================================== */

        .fonar-led {
            position: absolute;
            width: 100px;
            height: 35px;
            left: 70px;
            bottom: 444px;
            transform-style: preserve-3d;
            transform: rotateZ(-8deg);
        }

        .fonar-led-body {
            position: absolute;
            width: 100px;
            height: 28px;
            top: 0;

            border-radius: 16px 16px 9px 9px;

            background: linear-gradient(
                180deg,
                #aeb7c0,
                #56616b 40%,
                #252e38
            );

            border: 1px solid rgba(255,255,255,.25);

            box-shadow: 0 4px 8px rgba(0,0,0,.4);
            transform: translateZ(5px);
        }

        .fonar-led-diffuser {
            position: absolute;
            width: 78px;
            height: 8px;
            left: 11px;
            top: 24px;

            border-radius: 50%;

            background: #fff4e0;

            box-shadow:
                0 0 8px #fff4e0,
                0 0 22px rgba(255,244,224,.9),
                0 0 40px rgba(255,220,160,.6);

            transform: translateZ(6px);
        }

        .fonar-led-bloom {
            position: absolute;
            width: 130px;
            height: 65px;
            left: -15px;
            top: 18px;

            background: radial-gradient(
                ellipse,
                rgba(255,244,224,.55),
                rgba(255,220,160,.18) 42%,
                transparent 72%
            );

            filter: blur(22px);
            transform: translateZ(8px);
        }

        .fonar-led-cone {
            position: absolute;
            width: 170px;
            height: 220px;
            left: -35px;
            top: 25px;

            background: linear-gradient(
                180deg,
                rgba(255,244,224,.30),
                rgba(255,235,190,.12) 40%,
                transparent
            );

            clip-path: polygon(42% 0, 58% 0, 100% 100%, 0 100%);
            filter: blur(12px);

            opacity: .78;
            transform: translateZ(-2px);
            pointer-events: none;
        }

        /* =====================================
           ELECTRICAL CABINET
        ===================================== */

        .fonar-cabinet {
            position: absolute;
            width: 66px;
            height: 75px;
            left: -33px;
            bottom: 220px;

            transform-style: preserve-3d;
        }

        .fonar-cab-face {
            position: absolute;
            background: linear-gradient(
                135deg,
                #aeb5bb,
                #737d86 50%,
                #505a64
            );

            border: 1px solid rgba(255,255,255,.24);
            backface-visibility: hidden;
        }

        .fonar-cab-front,
        .fonar-cab-back {
            width: 66px;
            height: 75px;
        }

        .fonar-cab-front {
            transform: translateZ(12px);
        }

        .fonar-cab-back {
            transform: rotateY(180deg) translateZ(12px);
            filter: brightness(.55);
        }

        .fonar-cab-left,
        .fonar-cab-right {
            width: 24px;
            height: 75px;
            left: 21px;
        }

        .fonar-cab-left {
            transform: rotateY(-90deg) translateZ(33px);
            filter: brightness(.65);
        }

        .fonar-cab-right {
            transform: rotateY(90deg) translateZ(33px);
            filter: brightness(.8);
        }

        .fonar-cab-top,
        .fonar-cab-bottom {
            width: 66px;
            height: 24px;
            top: 25px;
        }

        .fonar-cab-top {
            transform: rotateX(90deg) translateZ(37px);
            background: #aeb7bf;
        }

        .fonar-cab-bottom {
            transform: rotateX(-90deg) translateZ(37px);
            background: #3c4650;
        }

        .fonar-cab-door {
            position: absolute;
            inset: 5px;

            border: 1px solid rgba(255,255,255,.32);
            border-radius: 2px;

            background: linear-gradient(
                135deg,
                rgba(220,225,230,.25),
                rgba(30,40,50,.12)
            );

            box-shadow:
                inset 0 0 5px rgba(0,0,0,.25);
        }

        .fonar-cab-label {
            position: absolute;
            left: 4px;
            right: 4px;
            top: 50%;

            transform: translateY(-50%);

            color: #202830;
            font-family: Arial, sans-serif;
            font-size: 9px;
            font-weight: 800;
            letter-spacing: .3px;
            text-align: center;
            white-space: nowrap;
        }

        .fonar-cab-lock {
            position: absolute;
            right: 3px;
            top: 50%;

            transform: translateY(-50%);

            width: 5px;
            height: 12px;
            border-radius: 2px;

            background: linear-gradient(
                180deg,
                #334155,
                #0f172a
            );

            border: 1px solid rgba(255,255,255,.25);
        }

        .fonar-cab-bolt {
            position: absolute;
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: #334155;
            box-shadow: inset 0 1px 0 rgba(255,255,255,.45);
        }

        .fonar-cab-bolt.tl { top: 3px; left: 3px; }
        .fonar-cab-bolt.tr { top: 3px; right: 3px; }
        .fonar-cab-bolt.bl { bottom: 3px; left: 3px; }
        .fonar-cab-bolt.br { bottom: 3px; right: 3px; }

        `;

        document.head.appendChild(style);

        console.log("FONAR: CSS добавлен");
    }

    // =========================================
    // CREATE 3D HTML
    // =========================================

    function createFonarHTML() {
        const element = document.createElement("div");

        element.className = MARKER_CLASS;

        element.innerHTML = `

            <div class="fonar-scene">

                <div class="fonar-haze"></div>

                <div class="fonar-world">

                    <div class="fonar-ground">
                        <div class="fonar-light-pool"></div>
                    </div>

                    <div class="fonar-pole">

                        <!-- MAST -->

                        <div class="fonar-mast">
                            <div class="fonar-mast-face fonar-mast-front"></div>
                            <div class="fonar-mast-face fonar-mast-back"></div>
                            <div class="fonar-mast-face fonar-mast-left"></div>
                            <div class="fonar-mast-face fonar-mast-right"></div>
                        </div>

                        <!-- BASE -->

                        <div class="fonar-base">
                            <div class="fonar-base-face fonar-base-front"></div>
                            <div class="fonar-base-face fonar-base-back"></div>
                            <div class="fonar-base-face fonar-base-left"></div>
                            <div class="fonar-base-face fonar-base-right"></div>
                            <div class="fonar-base-top"></div>
                        </div>

                        <!-- ARM -->

                        <div class="fonar-arm"></div>

                        <!-- LED -->

                        <div class="fonar-led">
                            <div class="fonar-led-body"></div>
                            <div class="fonar-led-diffuser"></div>
                            <div class="fonar-led-bloom"></div>
                            <div class="fonar-led-cone"></div>
                        </div>

                        <!-- CABINET -->

                        <div class="fonar-cabinet">

                            <div class="fonar-cab-face fonar-cab-front">

                                <div class="fonar-cab-door">

                                    <span class="fonar-cab-bolt tl"></span>
                                    <span class="fonar-cab-bolt tr"></span>
                                    <span class="fonar-cab-bolt bl"></span>
                                    <span class="fonar-cab-bolt br"></span>

                                    <div class="fonar-cab-label">
                                        ОВН 677
                                    </div>

                                    <div class="fonar-cab-lock"></div>

                                </div>

                            </div>

                            <div class="fonar-cab-face fonar-cab-back"></div>
                            <div class="fonar-cab-face fonar-cab-left"></div>
                            <div class="fonar-cab-face fonar-cab-right"></div>
                            <div class="fonar-cab-face fonar-cab-top"></div>
                            <div class="fonar-cab-face fonar-cab-bottom"></div>

                        </div>

                    </div>

                </div>

            </div>
        `;

        return element;
    }

    // =========================================
    // ADD FONAR TO MAP
    // =========================================

    function addFonar() {

        const map = window.map;

        if (!map) {
            console.error("FONAR: window.map не найден");
            return;
        }

        if (!window.maplibregl) {
            console.error("FONAR: maplibregl не найден");
            return;
        }

        console.log("FONAR: создание 3D фонаря");

        injectFonarCSS();

        if (fonarMarker) {
            fonarMarker.remove();
            fonarMarker = null;
        }

        fonarElement = createFonarHTML();

        fonarWorld = fonarElement.querySelector(".fonar-world");
/*
        fonarMarker = new window.maplibregl.Marker({
            element: fonarElement,
            anchor: "bottom",
            pitchAlignment: "viewport",
            rotationAlignment: "viewport"
        })
            .setLngLat([FONAR.lng, FONAR.lat])
            .addTo(map);*/
        
fonarMarker = new window.maplibregl.Marker({
    element: fonarElement,
    anchor: "bottom",
    pitchAlignment: "viewport",
    rotationAlignment: "viewport"
})
    .setLngLat([FONAR.lng, FONAR.lat])
    .addTo(map);



window.fonarMarker = fonarMarker;
window.fonarElement = fonarElement;

        // =====================================
        // ROTATION
        // =====================================

        let camX = 12;
        let camY = FONAR.rotation;

        function updateRotation() {
            if (!fonarWorld) return;

            fonarWorld.style.setProperty("--fonar-rx", camX + "deg");
            fonarWorld.style.setProperty("--fonar-ry", camY + "deg");
        }

        // Вращение мышью и пальцем

        let isDragging = false;
        let lastX = 0;
        let lastY = 0;

        fonarElement.addEventListener("pointerdown", (e) => {
            isDragging = true;
            lastX = e.clientX;
            lastY = e.clientY;

            fonarElement.setPointerCapture(e.pointerId);
        });

        fonarElement.addEventListener("pointermove", (e) => {
            if (!isDragging) return;

            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;

            lastX = e.clientX;
            lastY = e.clientY;

            camY += dx * 0.45;
            camX = Math.max(-25, Math.min(42, camX - dy * 0.25));

            updateRotation();
        });

        fonarElement.addEventListener("pointerup", () => {
            isDragging = false;
        });

        fonarElement.addEventListener("pointercancel", () => {
            isDragging = false;
        });

        updateRotation();

        // =====================================
        // AUTO PERSPECTIVE
        // =====================================
/*
        function updatePerspective() {
            if (!fonarElement || !fonarWorld) return;

            const zoom = map.getZoom();

            const MIN_SCALE = 0.08;
            const MAX_SCALE = 0.4;

            const scale = Math.max(
                MIN_SCALE,
                Math.min(
                    MAX_SCALE,
                    FONAR.scale * Math.pow(2, zoom - 18)
                )
            );

            const perspective =
                map.getContainer().clientHeight * 1.5;

            fonarWorld.style.setProperty(
                "--fonar-scale",
                scale
            );

            fonarElement.style.setProperty(
                "--fonar-perspective",
                perspective + "px"
            );
        }

        map.on("move", updatePerspective);
        map.on("resize", updatePerspective);

        updatePerspective();*/
        function updatePerspective() {
    if (!fonarElement || !fonarWorld) return;

    const MIN_SCALE = 0.05;
    const MAX_SCALE = 0.5;

    const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE,
        0.35 * Math.pow(2, map.getZoom() - 18)
    ));

    const s = fonarWorld.style;
    s.setProperty("--fonar-scale", scale);
    s.setProperty("--fonar-rx", (map.getPitch() - 90) + "deg");
    s.setProperty("--fonar-ry", (FONAR.rotation + map.getBearing()) + "deg");

    fonarElement.style.setProperty(
        "--fonar-perspective",
        map.getContainer().clientHeight * 1.5 + "px"
    );
}

map.on("move", updatePerspective);
map.on("resize", updatePerspective);
updatePerspective();

        console.log(
            "FONAR: 3D МОДЕЛЬ УСПЕШНО ДОБАВЛЕНА",
            FONAR
        );
    }

    // =========================================
    // CAMERA
    // =========================================

    function focusFonar() {
        const map = window.map;

        if (!map) return;

        map.flyTo({
            center: [FONAR.lng, FONAR.lat],
            zoom: 18,
            pitch: 65,
            bearing: -20,
            duration: 2500
        });
    }

    // =========================================
    // INITIALIZATION
    // =========================================

    console.log("FONAR: поиск карты...");

    const map = window.map;

    if (!map) {
        console.error("FONAR: window.map не найден");
        return;
    }

    console.log("FONAR: карта найдена");

    map.on("load", () => {
        console.log("FONAR: карта загружена");
        addFonar();
    });

    map.on("style.load", () => {
        console.log("FONAR: стиль карты загружен");

        if (!fonarMarker) {
            addFonar();
        }
    });

    if (map.loaded() && map.isStyleLoaded()) {
        console.log("FONAR: карта уже готова");

        if (!fonarMarker) {
            addFonar();
        }
    }

    window.focusFonar = focusFonar;

})();
