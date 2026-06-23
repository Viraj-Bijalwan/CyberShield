/**
 * CyberShield — World Map (v3 - D3.js + TopoJSON)
 * Renders an exact, perfectly shaped dotted world map using real geographic data.
 * Animate curved attack arcs between cybercrime hotspots.
 */
(function () {
    /* ─── Cybercrime attack routes [source → destination] ──────────────────── */
    const ATTACK_ROUTES = [
        { start: { lat: 35.86,  lng: 104.19 }, end: { lat: 37.09,  lng: -95.71 },  label: 'China → USA'       },
        { start: { lat: 55.75,  lng:  37.61 }, end: { lat: 51.50,  lng:  -0.12 },  label: 'Russia → UK'       },
        { start: { lat: 35.86,  lng: 104.19 }, end: { lat: 36.20,  lng: 127.88 },  label: 'China → S.Korea'   },
        { start: { lat: 36.20,  lng: 127.88 }, end: { lat: 35.86,  lng: 104.19 },  label: 'N.Korea → China'   },
        { start: { lat:  9.08,  lng:   8.67 }, end: { lat: 48.85,  lng:   2.35 },  label: 'Nigeria → France'  },
        { start: { lat: 55.75,  lng:  37.61 }, end: { lat: 28.61,  lng:  77.20 },  label: 'Russia → India'    },
        { start: { lat: 37.09,  lng: -95.71 }, end: { lat:-14.23,  lng: -51.92 },  label: 'USA → Brazil'      },
        { start: { lat: 32.42,  lng:  53.68 }, end: { lat: 51.50,  lng:  -0.12 },  label: 'Iran → UK'         },
        { start: { lat:-14.23,  lng: -51.92 }, end: { lat: 38.72,  lng:  -9.13 },  label: 'Brazil → Portugal' },
        { start: { lat: 35.86,  lng: 104.19 }, end: { lat:-25.27,  lng: 133.77 },  label: 'China → Australia' },
        { start: { lat: 55.75,  lng:  37.61 }, end: { lat: 37.09,  lng: -95.71 },  label: 'Russia → USA'      },
        { start: { lat:  9.08,  lng:   8.67 }, end: { lat: 37.09,  lng: -95.71 },  label: 'Nigeria → USA'     },
    ];

    const canvas = document.getElementById('world-map-canvas');
    const ctx    = canvas.getContext('2d');

    // Base coordinate system
    const BASE_W = 1000;
    const BASE_H = 500;
    let projection;
    
    let dots  = [];
    let arcs  = [];
    let isDark = true;
    let routeIndex = 0;
    let mapLoaded = false;

    /* ─── Theme colours ────────────────────────────────────────────────────── */
    function pal() {
        return isDark
            ? { bg: '#030305', dot: '#3f3f4e', arc: '#3b82f6', node: '#60a5fa', label: 'rgba(255,255,255,0.7)' }
            : { bg: '#ffffff', dot: '#9ca3af', arc: '#0ea5e9', node: '#0284c7', label: 'rgba(0,0,0,0.6)'       };
    }

    /* ─── Load GeoJSON and Generate Dot Grid ───────────────────────────────── */
    async function initMap() {
        try {
            // Load TopoJSON for countries (110m resolution is perfect for dots)
            const res = await fetch('https://unpkg.com/world-atlas@2.0.2/countries-110m.json');
            const world = await res.json();
            const geojson = topojson.feature(world, world.objects.countries);

            // D3 projection that fits exactly inside our BASE coordinate system
            // We scale it down slightly to leave padding
            projection = d3.geoEquirectangular().fitSize([BASE_W, BASE_H * 1.1], geojson).translate([BASE_W/2, BASE_H/2 + 20]);

            // Draw to offscreen canvas
            const off = document.createElement('canvas');
            off.width = BASE_W; off.height = BASE_H;
            const octx = off.getContext('2d');
            const path = d3.geoPath(projection, octx);

            octx.fillStyle = '#000';
            octx.fillRect(0, 0, BASE_W, BASE_H); // Black background
            octx.fillStyle = '#fff';             // White continents
            octx.beginPath();
            path(geojson);
            octx.fill();

            // Extract pixels and build dots
            const imgData = octx.getImageData(0, 0, BASE_W, BASE_H).data;
            const step = 6; // Grid spacing
            dots = [];

            for (let y = 0; y < BASE_H; y += step) {
                for (let x = 0; x < BASE_W; x += step) {
                    const i = (y * BASE_W + x) * 4;
                    // If pixel is white (on land)
                    if (imgData[i] > 128) {
                        // Jitter slightly for a more organic feel or keep rigid
                        dots.push({ x, y });
                    }
                }
            }
            mapLoaded = true;
        } catch (e) {
            console.error("Map data failed to load", e);
        }
    }

    /* ─── Arc object factory ───────────────────────────────────────────────── */
    function makeArc(route) {
        if (!projection) return null;
        // Map lat/lng to base coordinates
        const s = projection([route.start.lng, route.start.lat]);
        const e = projection([route.end.lng, route.end.lat]);

        const sx = s[0], sy = s[1];
        const ex = e[0], ey = e[1];

        // Control point: midpoint raised by a fraction of chord length
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2 - Math.hypot(ex - sx, ey - sy) * 0.25;

        return {
            sx, sy, ex, ey, cx: mx, cy: my,
            label: route.label,
            t: 0,
            speed: 0.003 + Math.random() * 0.002, // Adjust speed
            done: false,
        };
    }

    /* ─── Bezier curve calculation ─────────────────────────────────────────── */
    function bezier(arc, t) {
        const mt = 1 - t;
        return {
            x: mt * mt * arc.sx + 2 * mt * t * arc.cx + t * t * arc.ex,
            y: mt * mt * arc.sy + 2 * mt * t * arc.cy + t * t * arc.ey
        };
    }

    /* ─── Drawing Primitives ───────────────────────────────────────────────── */
    function drawNode(x, y, alpha = 1) {
        const p = pal();
        // Core
        ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = p.node;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
        // Outer glow
        const g = ctx.createRadialGradient(x, y, 0, x, y, 12);
        g.addColorStop(0,   hexToRgba(p.node, 0.5 * alpha));
        g.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = g; ctx.fill();
    }

    function drawLabel(x, y, text, alpha = 1) {
        const p = pal();
        ctx.font = `600 10px 'JetBrains Mono', monospace`;
        ctx.fillStyle = p.label;
        ctx.globalAlpha = alpha;
        ctx.fillText(text, x + 8, y - 6);
        ctx.globalAlpha = 1;
    }

    /* ─── Render Loop ──────────────────────────────────────────────────────── */
    function render() {
        const p = pal();
        
        // Reset transform to clear full canvas
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (!mapLoaded) {
            requestAnimationFrame(render);
            return;
        }

        // Calculate scaling to fit BASE inside actual canvas (cover horizontally, center vertically)
        const scaleX = canvas.width / BASE_W;
        // We'll scale uniformly using width to keep aspect ratio, 
        // but recenter vertically if screen is taller
        const scale = scaleX;
        const offsetY = (canvas.height - (BASE_H * scale)) / 2;

        ctx.setTransform(scale, 0, 0, scale, 0, offsetY);

        // 1. Draw Dots
        ctx.fillStyle = p.dot;
        ctx.beginPath();
        for (let i = 0; i < dots.length; i++) {
            const d = dots[i];
            ctx.moveTo(d.x + 1, d.y);
            ctx.arc(d.x, d.y, 1, 0, Math.PI * 2);
        }
        ctx.fill();

        // 2. Process Arcs
        arcs = arcs.filter(a => !a.done);
        arcs.forEach(arc => {
            arc.t += arc.speed;
            if (arc.t >= 1) { arc.done = true; return; }

            const fadeAlpha = arc.t > 0.7 ? 1 - (arc.t - 0.7) / 0.3 : 1;

            // Draw Arc Trail
            ctx.beginPath();
            const start = bezier(arc, 0);
            ctx.moveTo(start.x, start.y);
            const steps = 60;
            for (let i = 1; i <= steps; i++) {
                const pt = bezier(arc, (i / steps) * arc.t);
                ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = hexToRgba(p.arc, 0.7 * fadeAlpha);
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Draw Head
            const head = bezier(arc, arc.t);
            ctx.beginPath(); ctx.arc(head.x, head.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = p.arc;
            ctx.globalAlpha = fadeAlpha;
            ctx.fill();
            ctx.globalAlpha = 1;

            // Nodes & Labels
            drawNode(arc.sx, arc.sy, 0.9);
            drawLabel(arc.sx, arc.sy, arc.label.split('→')[0].trim(), 0.8);

            if (arc.t > 0.85) {
                const arrive = (arc.t - 0.85) / 0.15;
                drawNode(arc.ex, arc.ey, arrive);
                drawLabel(arc.ex, arc.ey, arc.label.split('→')[1].trim(), arrive * 0.8);
            }
        });

        requestAnimationFrame(render);
    }

    /* ─── Spawner ──────────────────────────────────────────────────────────── */
    function spawnNext() {
        if (!mapLoaded) return;
        const route = ATTACK_ROUTES[routeIndex % ATTACK_ROUTES.length];
        routeIndex++;
        const arc = makeArc(route);
        if (arc) arcs.push(arc);
    }

    /* ─── Live Counter ─────────────────────────────────────────────────────── */
    function animateCounter() {
        const el = document.getElementById('live-attack-count');
        if (!el) return;
        setInterval(() => {
            const current = parseInt(el.textContent.replace(/,/g, '')) || 2847;
            const boost = Math.floor(Math.random() * 5);
            el.textContent = (current + boost).toLocaleString();
        }, 800);
    }

    /* ─── Utils ────────────────────────────────────────────────────────────── */
    function resize() {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function syncTheme() {
        isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    }

    function hexToRgba(hex, alpha) {
        const r = parseInt(hex.slice(1,3),16);
        const g = parseInt(hex.slice(3,5),16);
        const b = parseInt(hex.slice(5,7),16);
        return `rgba(${r},${g},${b},${alpha})`;
    }

    /* ─── Boot ─────────────────────────────────────────────────────────────── */
    async function init() {
        syncTheme();
        resize();
        
        new MutationObserver(syncTheme)
            .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        window.addEventListener('resize', resize);

        // Fetch topojson and build map
        await initMap();

        // Start render loop
        render();

        // Launch arcs
        spawnNext();
        setTimeout(spawnNext, 1200);
        setTimeout(spawnNext, 2400);
        setInterval(() => {
            if (arcs.length < 8) spawnNext();
        }, 1500);

        animateCounter();
    }

    init();
})();
