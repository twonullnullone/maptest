console.log("OFFICE.JS: файл загружен");

(() => {
    "use strict";

    // =========================================
    // CONFIGURATION
    // =========================================

    const OFFICE = {
        lng: 69.629321,
        lat: 42.349357,
        rotation: 73,
    };

    const MARKER_CLASS = "office-3d-marker";
    const STYLE_ID = "office-3d-css-style";

    let officeMarker = null;
    let officeElement = null;

    // =========================================
    // CSS
    // =========================================

    function injectOfficeCSS() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = STYLE_ID;

        style.textContent = `

        .${MARKER_CLASS} {
            width: 560px;
            height: 420px;
            position: relative;
            pointer-events: none;
            overflow: visible;
        }

        .office-scene {
            position: absolute;
            inset: 0;
            display: grid;
            place-items: center;
            perspective: var(--office-perspective, 1600px);
            overflow: visible;
        }

   .office-cam {
    position: relative;
    width: 0;
    height: 0;
    transform-style: preserve-3d;
    transform: scale3d(
        var(--office-scale, .35),
        var(--office-scale, .35),
        var(--office-scale, .35)
    );
}

.office-stage {
    position: absolute;
    left: 0;
    top: 0;
    transform-style: preserve-3d;
    transform:
        rotateX(calc(-1 * var(--office-tilt, 90deg)))
        rotateY(var(--office-rotation, -35deg));
}

   @keyframes office-spin {
    from {
        transform:
            rotateX(calc(-1 * var(--office-tilt, 20deg)))
            rotateY(var(--office-rotation, -35deg));
    }

    to {
        transform:
            rotateX(calc(-1 * var(--office-tilt, 20deg)))
            rotateY(calc(var(--office-rotation, -35deg) + 360deg));
    }
}

        @media (prefers-reduced-motion: reduce) {
            .office-stage {
                animation: none;
            }
        }

        /*.office-ground {
            position: absolute;
            width: 560px;
            height: 420px;
            left: -280px;
            top: -210px;
            background: var(--office-ground);
            border-radius: 18px;
            transform: rotateX(90deg);
        }*/

        .office-b {
            position: absolute;
            left: calc(var(--w) / -2);
            top: calc(var(--h) / -2);

            width: var(--w);
            height: var(--h);

            transform-style: preserve-3d;

            transform: translate3d(
                var(--x, 0px),
                calc(var(--h) / -2 - var(--y, 0px)),
                var(--z, 0px)
            );
        }

        .office-b > div {
            position: absolute;
            left: 0;
            top: 0;
            width: var(--w);
            height: var(--h);
            background: var(--c);
        }

        .office-b > .fr {
            transform: translateZ(calc(var(--d) / 2));
        }

        .office-b > .bk {
            transform:
                rotateY(180deg)
                translateZ(calc(var(--d) / 2));
            filter: brightness(.82);
        }

        .office-b > .rt,
        .office-b > .lf {
            width: var(--d);
            left: calc((var(--w) - var(--d)) / 2);
        }

        .office-b > .rt {
            transform:
                rotateY(90deg)
                translateZ(calc(var(--w) / 2));
            filter: brightness(.9);
        }

        .office-b > .lf {
            transform:
                rotateY(-90deg)
                translateZ(calc(var(--w) / 2));
            filter: brightness(.82);
        }

        .office-b > .tp,
        .office-b > .bt {
            height: var(--d);
            top: calc((var(--h) - var(--d)) / 2);
        }

        .office-b > .tp {
            transform:
                rotateX(90deg)
                translateZ(calc(var(--h) / 2));
            filter: brightness(1.05);
        }

        .office-b > .bt {
            transform:
                rotateX(-90deg)
                translateZ(calc(var(--h) / 2));
        }

        .office-sl {
            --c: var(--office-slab);
        }

        .office-core {
            --c: var(--office-core);
        }

        .office-accent {
            --c: var(--office-accent);
        }

        .office-glass > div {
            background:
                linear-gradient(
                    135deg,
                    rgba(255,255,255,.34),
                    rgba(255,255,255,.04) 42%,
                    rgba(255,255,255,.18)
                ),
                var(--office-tint);

            border: 1px solid rgba(255,255,255,.4);

            backdrop-filter:
                blur(10px) saturate(1.5);

            -webkit-backdrop-filter:
                blur(10px) saturate(1.5);

            filter: none !important;
            backface-visibility: hidden;
        }

        .office-glass > div::after {
            content: "";
            position: absolute;
            inset: 0;

            background:
                repeating-linear-gradient(
                    90deg,
                    var(--office-line) 0 2px,
                    transparent 2px var(--cx)
                ),
                repeating-linear-gradient(
                    0deg,
                    var(--office-line) 0 2px,
                    transparent 2px var(--cy)
                );
        }

        .office-glass > .tp,
        .office-glass > .bt {
            display: none;
        }

        /* LIGHT THEME */

        .office-scene {
            --office-ground: #e4e8ee;
            --office-tint: rgba(120,170,215,.22);
            --office-line: rgba(25,35,50,.55);
            --office-slab: #e9ebef;
            --office-core: #3a4250;
            --office-accent: #ff8a5c;
        }

        /* DARK THEME */

        @media (prefers-color-scheme: dark) {
            .office-scene {
                --office-ground: #1d222a;
                --office-tint: rgba(110,160,220,.18);
                --office-line: rgba(8,12,18,.7);
                --office-slab: #b9bfc9;
                --office-core: #232a35;
            }
        }

        `;

        document.head.appendChild(style);

        console.log("OFFICE: CSS добавлен");
    }

    // =========================================
    // CREATE BUILDING
    // =========================================

    function createOfficeHTML() {
        const element = document.createElement("div");

        element.className = MARKER_CLASS;

        element.innerHTML = `

        <div class="office-scene">

            <div class="office-cam">

                <div class="office-stage">

                   <!-- <div class="office-ground"></div>-->

                    <!-- CENTRAL CORE -->

                    <div class="office-b office-core"
                        style="--w:44px;--h:300px;--d:44px;--z:-20px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <!-- TOWER FLOORS -->

                    ${[99, 148, 197, 246]
                        .map(
                            (y) => `
                        <div class="office-b office-sl"
                            style="--w:116px;--h:5px;--d:116px;--y:${y}px;--z:-20px">
                            <div class="fr"></div>
                            <div class="bk"></div>
                            <div class="rt"></div>
                            <div class="lf"></div>
                            <div class="tp"></div>
                            <div class="bt"></div>
                        </div>
                    `,
                        )
                        .join("")}

                    <!-- ROOF -->

                    <div class="office-b office-sl"
                        style="--w:132px;--h:8px;--d:132px;--y:296px;--z:-20px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <!-- TOP ACCENT -->

                    <div class="office-b office-accent"
                        style="--w:40px;--h:10px;--d:40px;--y:304px;--x:-30px;--z:-35px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <!-- PODIUM -->

                    <div class="office-b office-sl"
                        style="--w:216px;--h:5px;--d:126px;--y:22px;--z:30px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <div class="office-b office-sl"
                        style="--w:228px;--h:6px;--d:138px;--y:44px;--z:30px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <!-- ENTRANCE CANOPY -->

                    <div class="office-b office-accent"
                        style="--w:84px;--h:4px;--d:30px;--y:30px;--z:110px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <!-- PODIUM GLASS -->

                    <div class="office-b office-glass"
                        style="--w:220px;--h:44px;--d:130px;--z:30px;--cx:55px;--cy:44px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                    <!-- TOWER GLASS -->

                    <div class="office-b office-glass"
                        style="--w:120px;--h:246px;--d:120px;--y:50px;--z:-20px;--cx:60px;--cy:49px">
                        <div class="fr"></div>
                        <div class="bk"></div>
                        <div class="rt"></div>
                        <div class="lf"></div>
                        <div class="tp"></div>
                        <div class="bt"></div>
                    </div>

                </div>

            </div>

        </div>

        `;

        return element;
    }

    // =========================================
    // ADD OFFICE TO MAP
    // =========================================

    function addOffice() {
        const map = window.map;

        if (!map) {
            console.error("OFFICE: window.map не найден");
            return;
        }

        if (!window.maplibregl) {
            console.error("OFFICE: maplibregl не найден");
            return;
        }

        console.log("OFFICE: создание 3D здания");

        injectOfficeCSS();

        if (officeMarker) {
            officeMarker.remove();
            officeMarker = null;
        }

        officeElement = createOfficeHTML();

        officeMarker = new window.maplibregl.Marker({
            element: officeElement,
            anchor: "center",
        })
            .setLngLat([OFFICE.lng, OFFICE.lat])
            .addTo(map);

        // SET ROTATION

        officeElement.style.setProperty(
            "--office-rotation",
            OFFICE.rotation + "deg",
        );

        // UPDATE SCALE WHEN ZOOM CHANGES

        // =========================================
        // AUTO PERSPECTIVE
        // =========================================
/*
  function updatePerspective() {
    if (!officeElement) return;

    // Размер растёт вместе с картой: +1 зум = в 2 раза больше
    
   // const scale = Math.min(2, 0.35 * Math.pow(2, map.getZoom() - 18));
 const scale = 10 * Math.pow(2, map.getZoom() - 18);
console.log("zoom:", map.getZoom().toFixed(2), "scale:", scale.toFixed(3));

    // Дистанция камеры, как у MapLibre при стандартном угле обзора
    const perspective = map.getContainer().clientHeight * 1.5;

    const tilt = 90 - map.getPitch();
    const rotation = OFFICE.rotation + map.getBearing();

    const s = officeElement.style;
    s.setProperty("--office-scale", scale);
    s.setProperty("--office-perspective", perspective + "px");
    s.setProperty("--office-tilt", tilt + "deg");
    s.setProperty("--office-rotation", rotation + "deg");
}

        // UPDATE ON MAP MOVEMENT

     map.on("move", updatePerspective);   // зум, наклон, поворот, перемещение
map.on("resize", updatePerspective);
        updatePerspective();

        console.log("OFFICE: CSS 3D MODEL УСПЕШНО ДОБАВЛЕНА", OFFICE);*/

         function updatePerspective() {
    if (!officeElement) return;

    // Размер растёт вместе с картой: +1 зум = в 2 раза больше
    
   // const scale = Math.min(2, 0.35 * Math.pow(2, map.getZoom() - 18));
const ZOOM_FAR = 2;    // здесь здание самое большое
const ZOOM_NEAR = 2;   // здесь самое маленькое
const SCALE_FAR = 0.2;
const SCALE_NEAR = 0.2;


// 0 на дальнем зуме, 1 на ближнем
const t = Math.max(0, Math.min(1,
    (map.getZoom() - ZOOM_FAR) / (ZOOM_NEAR - ZOOM_FAR)
));

//const scale = SCALE_FAR + (SCALE_NEAR - SCALE_FAR) * t;
const MIN_SCALE = 0.08; // меньше этого не станет
const MAX_SCALE = 0.4;  // больше этого не вырастет

const scale = Math.max(
    MIN_SCALE,
    Math.min(MAX_SCALE, 0.35 * Math.pow(2, map.getZoom() - 18))
);

    // Дистанция камеры, как у MapLibre при стандартном угле обзора
    const perspective = map.getContainer().clientHeight * 1.5;

    const tilt = 90 - map.getPitch();
    const rotation = OFFICE.rotation + map.getBearing();

    const s = officeElement.style;
    s.setProperty("--office-scale", scale);
    s.setProperty("--office-perspective", perspective + "px");
    s.setProperty("--office-tilt", tilt + "deg");
    s.setProperty("--office-rotation", rotation + "deg");
}

        // UPDATE ON MAP MOVEMENT

     map.on("move", updatePerspective);   // зум, наклон, поворот, перемещение
map.on("resize", updatePerspective);
        updatePerspective();

        console.log("OFFICE: CSS 3D MODEL УСПЕШНО ДОБАВЛЕНА", OFFICE);
    }

    // =========================================
    // CAMERA
    // =========================================

    function focusOffice() {
        const map = window.map;

        if (!map) return;

        map.flyTo({
            center: [OFFICE.lng, OFFICE.lat],
            zoom: 18,
            pitch: 65,
            bearing: -20,
            duration: 2500,
        });
    }

    // =========================================
    // INITIALIZATION
    // =========================================

    console.log("OFFICE: поиск карты...");

    const map = window.map;

    if (!map) {
        console.error("OFFICE: window.map не найден");
        return;
    }

    console.log("OFFICE: карта найдена");

    map.on("load", () => {
        console.log("OFFICE: карта загружена");

        console.log("Координаты центра:", map.getCenter());

        addOffice();
    });

    map.on("style.load", () => {
        console.log("OFFICE: стиль карты загружен");

        // Marker survives style changes.
        // Do not create a duplicate.

        if (!officeMarker) {
            addOffice();
        }
    });

    // MAP ALREADY LOADED

    if (map.loaded() && map.isStyleLoaded()) {
        console.log("OFFICE: карта уже готова");

        if (!officeMarker) {
            addOffice();
        }
    }

    window.focusOffice = focusOffice;
})();

/*console.log("OFFICE.JS: файл загружен");

const officeMap = window.map;

if (!map) {
    console.error("OFFICE: window.map не найден");
} else {
    console.log("OFFICE: карта найдена");

    map.on("load", () => {
        console.log("OFFICE: карта загружена");
        console.log("Стиль загружен:", map.isStyleLoaded());

        console.log(
            "Координаты центра:",
            map.getCenter()
        );
    });

    map.on("style.load", () => {
        console.log("OFFICE: стиль карты загружен");
    });
}*/

/*
console.log("OFFICE.JS: файл загружен");

(() => {
    "use strict";

    // =========================================
    // CONFIGURATION
    // =========================================

    const OFFICE = {
        lng: 69.629321,
        lat: 42.349357,
        rotation: 0
    };

    const COLORS = {
        slab: "#e9ebef",
        core: "#3a4250",
        accent: "#ff8a5c",
        glass: "#78aad7"
    };

    const SOURCE_ID = "office-3d-source";
    const SOLID_ID = "office-3d-solid";
    const GLASS_ID = "office-3d-glass";

    // =========================================
    // COORDINATE CONVERSION
    // =========================================

    const METERS_LAT = 111320;

    const METERS_LNG =
        111320 * Math.cos(
            OFFICE.lat * Math.PI / 180
        );

    function makeRing(cx, cy, width, depth) {

        const angle =
            OFFICE.rotation * Math.PI / 180;

        const corners = [
            [-width / 2, -depth / 2],
            [ width / 2, -depth / 2],
            [ width / 2,  depth / 2],
            [-width / 2,  depth / 2],
            [-width / 2, -depth / 2]
        ];

        return corners.map(([px, py]) => {

            const x = cx + px;
            const y = cy + py;

            const rotatedX =
                x * Math.cos(angle) +
                y * Math.sin(angle);

            const rotatedY =
                -x * Math.sin(angle) +
                y * Math.cos(angle);

            return [
                OFFICE.lng + rotatedX / METERS_LNG,
                OFFICE.lat + rotatedY / METERS_LAT
            ];
        });
    }

    // =========================================
    // BUILDING PART
    // =========================================

    function makePart(
        kind,
        color,
        cx,
        cy,
        width,
        depth,
        base,
        height
    ) {

        return {
            type: "Feature",

            properties: {
                kind,
                color,
                base,
                height
            },

            geometry: {
                type: "Polygon",
                coordinates: [
                    makeRing(cx, cy, width, depth)
                ]
            }
        };
    }

    // =========================================
    // BUILDING GEOMETRY
    // =========================================

    const features = [

        // CENTRAL CORE
        makePart(
            "solid", COLORS.core,
            0, 6,
            13, 13,
            0, 92
        ),

        // PODIUM
        makePart(
            "solid", COLORS.slab,
            0, -9,
            65, 38,
            6.6, 8.1
        ),

        makePart(
            "solid", COLORS.slab,
            0, -9,
            68.4, 41.4,
            13, 14.8
        ),

        // TOWER FLOOR SLABS
        ...[
            [29.7, 31.2],
            [44.4, 45.9],
            [59.1, 60.6],
            [73.8, 75.3]
        ].map(([base, top]) =>
            makePart(
                "solid", COLORS.slab,
                0, 6,
                34.8, 34.8,
                base, top
            )
        ),

        // TOWER ROOF
        makePart(
            "solid", COLORS.slab,
            0, 6,
            39.6, 39.6,
            88.8, 91.2
        ),

        // TOP ACCENT
        makePart(
            "solid", COLORS.accent,
            -9, 10.5,
            12, 12,
            91.2, 94.2
        ),

        // ENTRANCE CANOPY
        makePart(
            "solid", COLORS.accent,
            0, -33,
            25.2, 9,
            9, 10.2
        ),

        // PODIUM GLASS
        makePart(
            "glass", COLORS.glass,
            0, -9,
            66, 39,
            0, 13
        ),

        // TOWER GLASS
        makePart(
            "glass", COLORS.glass,
            0, 6,
            36, 36,
            15, 89
        )
    ];

    const officeData = {
        type: "FeatureCollection",
        features
    };

    // =========================================
    // OFFICE LABEL
    // =========================================

    let officeMarker = null;

    function addOfficeLabel(map) {

        if (!window.maplibregl) {
            console.error("OFFICE: maplibregl не найден");
            return;
        }

        if (officeMarker) {
            officeMarker.remove();
            officeMarker = null;
        }

        const element = document.createElement("div");

        element.className = "office-map-label";
        element.textContent = "Офис";

        officeMarker = new window.maplibregl.Marker({
            element,
            anchor: "bottom"
        })
        .setLngLat([
            OFFICE.lng,
            OFFICE.lat
        ])
        .addTo(map);
    }

    // =========================================
    // ADD BUILDING
    // =========================================

    function addOffice() {

        const map = window.map;

        console.log("OFFICE: проверка добавления здания");

        if (!map) {
            console.error("OFFICE: window.map не найден");
            return;
        }

        if (!map.isStyleLoaded()) {
            console.warn("OFFICE: стиль ещё не загружен");
            return;
        }

        console.log("OFFICE: стиль готов");

        // REMOVE OLD LAYERS

        if (map.getLayer(GLASS_ID)) {
            map.removeLayer(GLASS_ID);
        }

        if (map.getLayer(SOLID_ID)) {
            map.removeLayer(SOLID_ID);
        }

        if (map.getSource(SOURCE_ID)) {
            map.removeSource(SOURCE_ID);
        }

        // ADD GEOJSON SOURCE

        map.addSource(SOURCE_ID, {
            type: "geojson",
            data: officeData
        });

        console.log("OFFICE: GeoJSON source добавлен");

        // LABEL POSITION

        const firstSymbol = map
            .getStyle()
            .layers
            .find(layer => layer.type === "symbol");

        const beforeId = firstSymbol?.id;

        // COMMON PAINT

        const commonPaint = {

            "fill-extrusion-color": [
                "get", "color"
            ],

            "fill-extrusion-base": [
                "get", "base"
            ],

            "fill-extrusion-height": [
                "get", "height"
            ],

            "fill-extrusion-vertical-gradient": true
        };

        // SOLID STRUCTURE

        map.addLayer({
            id: SOLID_ID,
            type: "fill-extrusion",
            source: SOURCE_ID,

            filter: [
                "==",
                ["get", "kind"],
                "solid"
            ],

            paint: {
                ...commonPaint,
                "fill-extrusion-opacity": 1
            }

        }, beforeId);

        console.log("OFFICE: SOLID layer добавлен");

        // GLASS FACADE

        map.addLayer({
            id: GLASS_ID,
            type: "fill-extrusion",
            source: SOURCE_ID,

            filter: [
                "==",
                ["get", "kind"],
                "glass"
            ],

            paint: {
                ...commonPaint,
                "fill-extrusion-opacity": 0.38
            }

        }, beforeId);

        console.log("OFFICE: GLASS layer добавлен");

        // LABEL

        addOfficeLabel(map);

        console.log(
            "OFFICE: 3D BUILDING УСПЕШНО ДОБАВЛЕНО",
            OFFICE
        );
    }

    // =========================================
    // CAMERA
    // =========================================

    function focusOffice() {

        const map = window.map;

        if (!map) {
            console.error("OFFICE: карта не найдена");
            return;
        }

        map.flyTo({

            center: [
                OFFICE.lng,
                OFFICE.lat
            ],

            zoom: 18,
            pitch: 65,
            bearing: -20,
            duration: 2500
        });
    }

    // =========================================
    // MAP INITIALIZATION
    // =========================================

    console.log("OFFICE: поиск карты...");

    const map = window.map;

    if (!map) {

        console.error("OFFICE: window.map не найден");

        return;
    }

    console.log("OFFICE: карта найдена");

    // MAP LOAD

    map.on("load", () => {

        console.log("OFFICE: карта загружена");

        console.log(
            "Стиль загружен:",
            map.isStyleLoaded()
        );

        console.log(
            "Координаты центра:",
            map.getCenter()
        );

        addOffice();
    });

    // STYLE LOAD

    map.on("style.load", () => {

        console.log("OFFICE: стиль карты загружен");

        addOffice();
    });

    // IF MAP ALREADY LOADED

    if (map.loaded() && map.isStyleLoaded()) {

        console.log(
            "OFFICE: карта уже загружена, добавляем здание"
        );

        addOffice();
    }

    // GLOBAL CAMERA FUNCTION

    window.focusOffice = focusOffice;

})();
*/
