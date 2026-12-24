// A mathematical object per page, drawn as a line of light and colored by a luxury
// metal ramp. Hovering the curve opens a card with the equations that generate it
// and the live values at the point under the cursor. Until someone finds that out, a
// caption tethered to a bead riding the curve teases them into trying (see HINTS).
import * as THREE from 'three';

const TAU = Math.PI * 2;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const darkQuery = matchMedia('(prefers-color-scheme: dark)');

// Bronze -> antique gold -> gold -> champagne. Light mode uses a deeper ramp so it reads on ivory.
const RAMPS = {
    dark: ['#4a3418', '#8a6a35', '#b8924f', '#d9b65e', '#f3e5c0'],
    light: ['#3a2a14', '#5f4520', '#8a6a35', '#a8843f', '#c49b4a'],
};
const ramp = () => RAMPS[darkQuery.matches ? 'dark' : 'light'];

function rampColor(stops, s) {
    const x = Math.min(0.9999, Math.max(0, s)) * (stops.length - 1);
    const i = Math.floor(x), f = x - i;
    const a = new THREE.Color(stops[i]), b = new THREE.Color(stops[i + 1]);
    // Smoothstep between stops so the metal reads as polished, not banded.
    return a.lerp(b, f * f * (3 - 2 * f));
}

// Classic fourth-order Runge-Kutta over a vector field f.
function rk4(f, p0, h, n, skip) {
    const pts = [], vel = [];
    let p = p0.slice();
    for (let i = 0; i < n + skip; i++) {
        const k1 = f(p);
        const k2 = f(p.map((v, j) => v + (h / 2) * k1[j]));
        const k3 = f(p.map((v, j) => v + (h / 2) * k2[j]));
        const k4 = f(p.map((v, j) => v + h * k3[j]));
        p = p.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
        if (i >= skip) { pts.push(p); vel.push(f(p)); }
    }
    return { pts, vel };
}

const fmt = (v, d = 3) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
const vec = (a, d) => `(${a.map(v => fmt(v, d)).join(', ')})`;
const norm = a => Math.hypot(...a);

const FORMS = {
    lorenz() {
        const s = 10, r = 28, b = 8 / 3, h = 0.005;
        const f = ([x, y, z]) => [s * (y - x), x * (r - z) - y, x * y - b * z];
        const { pts, vel } = rk4(f, [0.1, 0, 0], h, 22000, 600);
        const c = Math.sqrt(b * (r - 1));
        return {
            name: 'Lorenz attractor',
            blurb: 'A three-variable model of convection. Two nearby starting points separate exponentially, yet every orbit stays on this butterfly.',
            tex: ['\\dot{x} = \\sigma\\,(y - x)', '\\dot{y} = x\\,(\\rho - z) - y', '\\dot{z} = x y - \\beta z'],
            params: '\\sigma = 10,\\quad \\rho = 28,\\quad \\beta = \\tfrac{8}{3}',
            method: `Integrated with RK4, step h = ${h}, ${pts.length.toLocaleString()} steps after a 600-step warm-up.`,
            facts: [
                ['equilibria', `C_{\\pm} = (\\pm\\sqrt{\\beta(\\rho-1)},\\, \\pm\\sqrt{\\beta(\\rho-1)},\\, \\rho-1)`],
                ['', `\\phantom{C_{\\pm}} = (\\pm ${c.toFixed(2)},\\, \\pm ${c.toFixed(2)},\\, 27)`],
                ['chaos rate', '\\lambda_{\\max} \\approx 0.906 \\text{ per unit time}'],
            ],
            pts, scalar: vel.map(norm),
            scalarTex: 's = \\dfrac{\\lVert \\dot{\\mathbf{x}} \\rVert - v_{\\min}}{v_{\\max} - v_{\\min}}',
            at: i => [
                ['t', fmt(i * h, 2)],
                ['\\mathbf{x}', vec(pts[i], 2)],
                ['\\dot{\\mathbf{x}}', vec(vel[i], 1)],
                ['\\lVert\\dot{\\mathbf{x}}\\rVert', fmt(norm(vel[i]), 2)],
            ],
        };
    },

    torus() {
        const P = 3, Q = 7, R = 2, rr = 0.8, n = 6000;
        const pos = t => [(R + rr * Math.cos(Q * t)) * Math.cos(P * t), (R + rr * Math.cos(Q * t)) * Math.sin(P * t), rr * Math.sin(Q * t)];
        const d1 = t => {
            const a = R + rr * Math.cos(Q * t), da = -rr * Q * Math.sin(Q * t);
            return [da * Math.cos(P * t) - a * P * Math.sin(P * t), da * Math.sin(P * t) + a * P * Math.cos(P * t), rr * Q * Math.cos(Q * t)];
        };
        const d2 = t => {
            const a = R + rr * Math.cos(Q * t), da = -rr * Q * Math.sin(Q * t), dda = -rr * Q * Q * Math.cos(Q * t);
            return [
                dda * Math.cos(P * t) - 2 * da * P * Math.sin(P * t) - a * P * P * Math.cos(P * t),
                dda * Math.sin(P * t) + 2 * da * P * Math.cos(P * t) - a * P * P * Math.sin(P * t),
                -rr * Q * Q * Math.sin(Q * t),
            ];
        };
        const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const ts = [], pts = [], kappa = [];
        for (let i = 0; i <= n; i++) {
            const t = (i / n) * TAU, v = d1(t);
            ts.push(t); pts.push(pos(t));
            kappa.push(norm(cross(v, d2(t))) / norm(v) ** 3);
        }
        // Neighbouring copies at slightly different tube radii weave the knot into a band.
        const at = (t, k) => [(R + k * Math.cos(Q * t)) * Math.cos(P * t), (R + k * Math.cos(Q * t)) * Math.sin(P * t), k * Math.sin(Q * t)];
        const strands = [0.62, 0.68, 0.74, 0.86, 0.92, 0.98].map(k => ts.map(t => at(t, k)));
        return {
            name: 'Torus knot T(3, 7)',
            strands, scale: 0.74,
            blurb: 'A closed curve on a torus. It winds 3 times around the axis and 7 times through the hole, and because gcd(3, 7) = 1 it never meets itself.',
            tex: [
                'x(\\varphi) = (R + r\\cos q\\varphi)\\cos p\\varphi',
                'y(\\varphi) = (R + r\\cos q\\varphi)\\sin p\\varphi',
                'z(\\varphi) = r\\sin q\\varphi',
            ],
            params: 'p = 3,\\quad q = 7,\\quad R = 2,\\quad r = 0.8,\\quad \\varphi \\in [0, 2\\pi)',
            method: `${n.toLocaleString()} samples of φ. Derivatives are exact, not finite differences.`,
            facts: [
                ['curvature', '\\kappa = \\dfrac{\\lVert \\mathbf{r}^{\\prime} \\times \\mathbf{r}^{\\prime\\prime} \\rVert}{\\lVert \\mathbf{r}^{\\prime} \\rVert^{3}}'],
                ['crossings', 'c = \\min\\big(p(q-1),\\, q(p-1)\\big) = 14'],
            ],
            pts, scalar: kappa,
            scalarTex: 's = \\dfrac{\\kappa - \\kappa_{\\min}}{\\kappa_{\\max} - \\kappa_{\\min}}',
            at: i => [
                ['\\varphi', fmt(ts[i], 3)],
                ['\\mathbf{r}', vec(pts[i], 2)],
                ['\\lVert\\mathbf{r}^{\\prime}\\rVert', fmt(norm(d1(ts[i])), 2)],
                ['\\kappa', fmt(kappa[i], 3)],
            ],
        };
    },

    aizawa() {
        const a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, ff = 0.1, h = 0.01;
        const f = ([x, y, z]) => [
            (z - b) * x - d * y,
            d * x + (z - b) * y,
            c + a * z - z ** 3 / 3 - (x * x + y * y) * (1 + e * z) + ff * z * x ** 3,
        ];
        const { pts, vel } = rk4(f, [0.1, 0, 0], h, 26000, 800);
        return {
            name: 'Aizawa attractor',
            scale: 0.76,
            blurb: 'Orbits spiral around a sphere-like shell and escape through a tube along its axis, then fall back to spiral again.',
            tex: [
                '\\dot{x} = (z - b)\\,x - d\\,y',
                '\\dot{y} = d\\,x + (z - b)\\,y',
                '\\dot{z} = c + a z - \\tfrac{z^{3}}{3} - (x^{2} + y^{2})(1 + e z) + f z x^{3}',
            ],
            params: 'a = 0.95,\\; b = 0.7,\\; c = 0.6,\\; d = 3.5,\\; e = 0.25,\\; f = 0.1',
            method: `Integrated with RK4, step h = ${h}, ${pts.length.toLocaleString()} steps after an 800-step warm-up.`,
            facts: [
                ['angular speed', '\\dot{\\theta} = \\dfrac{x\\dot{y} - y\\dot{x}}{x^{2} + y^{2}} = d = 3.5'],
            ],
            pts, scalar: vel.map(norm),
            scalarTex: 's = \\dfrac{\\lVert \\dot{\\mathbf{x}} \\rVert - v_{\\min}}{v_{\\max} - v_{\\min}}',
            at: i => [
                ['t', fmt(i * h, 2)],
                ['\\mathbf{x}', vec(pts[i], 3)],
                ['\\dot{\\mathbf{x}}', vec(vel[i], 2)],
                ['\\lVert\\dot{\\mathbf{x}}\\rVert', fmt(norm(vel[i]), 3)],
            ],
        };
    },

    thomas() {
        const b = 0.208186, h = 0.05;
        const f = ([x, y, z]) => [Math.sin(y) - b * x, Math.sin(z) - b * y, Math.sin(x) - b * z];
        const { pts, vel } = rk4(f, [0.1, 0, 0], h, 60000, 1000);
        return {
            name: 'Thomas attractor',
            blurb: 'A cyclically symmetric system: swap x → y → z and the equations are unchanged. With damping b near 0.208 it is chaotic.',
            tex: ['\\dot{x} = \\sin y - b\\,x', '\\dot{y} = \\sin z - b\\,y', '\\dot{z} = \\sin x - b\\,z'],
            params: 'b = 0.208186',
            method: `Integrated with RK4, step h = ${h}, ${pts.length.toLocaleString()} steps after a 1,000-step warm-up.`,
            facts: [
                ['divergence', '\\nabla \\cdot \\mathbf{f} = -3b < 0'],
                ['as b → 0', '\\text{a deterministic random walk}'],
            ],
            pts, scalar: vel.map(norm),
            scalarTex: 's = \\dfrac{\\lVert \\dot{\\mathbf{x}} \\rVert - v_{\\min}}{v_{\\max} - v_{\\min}}',
            at: i => [
                ['t', fmt(i * h, 1)],
                ['\\mathbf{x}', vec(pts[i], 2)],
                ['\\dot{\\mathbf{x}}', vec(vel[i], 3)],
                ['\\lVert\\dot{\\mathbf{x}}\\rVert', fmt(norm(vel[i]), 3)],
            ],
        };
    },
};

// What each object says to get hovered. `pace` is how many curve samples its bead covers per second.
const HINTS = {
    torus: { line: 'I’m knot as complicated as I look.', pace: 200 },
    lorenz: { line: 'One tiny hover. Wildly different outcome.', pace: 60 },
    aizawa: { line: 'I’ve been going in circles waiting for you.', pace: 60 },
    thomas: { line: 'Come closer. I’ll confess my sines.', pace: 40 },
};

function init(form, hint) {
    const canvas = document.getElementById('math-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 5);

    // Center and fit the curve inside the unit sphere.
    const n = form.pts.length;
    const box = new THREE.Box3();
    form.pts.forEach(p => box.expandByPoint(new THREE.Vector3(...p)));
    const center = box.getCenter(new THREE.Vector3());
    let rad = 0;
    [form.pts, ...(form.strands || [])].forEach(list => list.forEach(p => { rad = Math.max(rad, new THREE.Vector3(...p).distanceTo(center)); }));
    const positions = new Float32Array(n * 3);
    form.pts.forEach((p, i) => {
        positions[i * 3] = (p[0] - center.x) / rad;
        positions[i * 3 + 1] = (p[1] - center.y) / rad;
        positions[i * 3 + 2] = (p[2] - center.z) / rad;
    });

    let lo = Infinity, hi = -Infinity;
    form.scalar.forEach(v => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
    const sNorm = form.scalar.map(v => (v - lo) / (hi - lo || 1));
    const colors = new Float32Array(n * 3);
    const paint = () => {
        const stops = ramp();
        sNorm.forEach((s, i) => rampColor(stops, s).toArray(colors, i * 3));
        geo.attributes.color.needsUpdate = true;
        line.material.blending = darkQuery.matches ? THREE.AdditiveBlending : THREE.NormalBlending;
        line.material.opacity = darkQuery.matches ? 0.85 : 0.7;
        line.material.needsUpdate = true;
    };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
    const group = new THREE.Group();
    group.add(line);
    const strandGeos = (form.strands || []).map(st => {
        const g = new THREE.BufferGeometry();
        const arr = new Float32Array(n * 3);
        st.forEach((p, i) => {
            arr[i * 3] = (p[0] - center.x) / rad; arr[i * 3 + 1] = (p[1] - center.y) / rad; arr[i * 3 + 2] = (p[2] - center.z) / rad;
        });
        g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        g.setAttribute('color', geo.attributes.color);
        group.add(new THREE.Line(g, line.material));
        return g;
    });
    group.scale.setScalar(form.scale || 1);
    group.rotation.set(-0.9, 0, 0.35);
    scene.add(group);
    paint();
    darkQuery.addEventListener('change', paint);

    // The marker that sits on the hovered point.
    const marker = new THREE.Mesh(
        new THREE.RingGeometry(0.028, 0.038, 40),
        new THREE.MeshBasicMaterial({ color: 0xf3e5c0, transparent: true, opacity: 0.95, depthTest: false }),
    );
    marker.visible = false;
    scene.add(marker);

    let wide = false;
    function resize() {
        const w = innerWidth, h = innerHeight;
        wide = w >= 1100;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // On wide screens move the object into the right-hand margin, beside the text column.
        if (wide) camera.setViewOffset(w, h, -w * 0.33, 0, w, h); else camera.clearViewOffset();
        camera.updateProjectionMatrix();
        canvas.classList.toggle('behind', !wide);
    }
    addEventListener('resize', resize);
    resize();

    // Draw the curve in once, then turn slowly.
    const start = performance.now();
    const drawMs = reduceMotion ? 0 : 2600;
    let hoverIdx = -1;
    const card = document.getElementById('math-card');
    buildCard(card, form);

    const mouse = { x: 0, y: 0, active: false };
    addEventListener('pointermove', e => {
        mouse.x = e.clientX; mouse.y = e.clientY;
        mouse.active = e.pointerType === 'mouse' && wide && !e.target.closest('a, p, h1, h2, li, nav, img, #math-card');
    });
    document.addEventListener('pointerleave', () => { mouse.active = false; });

    const v = new THREE.Vector3();
    let nearest = Infinity; // pixels from the cursor to the curve, for the hint
    function pick() {
        nearest = Infinity;
        if (!mouse.active) return -1;
        group.updateMatrixWorld();
        const w = innerWidth, h = innerHeight;
        let best = -1, bestD = Infinity;
        for (let i = 0; i < n; i += 2) {
            v.fromArray(positions, i * 3).applyMatrix4(group.matrixWorld).project(camera);
            const dx = (v.x * 0.5 + 0.5) * w - mouse.x, dy = (-v.y * 0.5 + 0.5) * h - mouse.y;
            const d = dx * dx + dy * dy;
            if (d < bestD) { bestD = d; best = i; }
        }
        nearest = Math.sqrt(bestD);
        return nearest < 14 ? best : -1;
    }

    const teaser = buildTeaser(form, hint);
    function tease(now) {
        const i = reduceMotion ? Math.floor(n / 3) : Math.floor(((now - start) / 1000) * hint.pace) % n;
        group.updateMatrixWorld();
        v.fromArray(positions, i * 3).applyMatrix4(group.matrixWorld).project(camera);
        teaser.update((v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, nearest);
    }

    function frame(now) {
        const k = drawMs ? Math.min(1, (now - start) / drawMs) : 1;
        const drawn = Math.floor(n * (1 - (1 - k) ** 3));
        geo.setDrawRange(0, drawn);
        strandGeos.forEach(g => g.setDrawRange(0, drawn));
        const idx = k === 1 ? pick() : -1;
        if (idx !== hoverIdx) {
            hoverIdx = idx;
            if (idx >= 0) { showCard(card, form, idx, sNorm[idx]); teaser.found(); } else card.hidden = true;
        }
        if (idx >= 0) {
            marker.position.fromArray(positions, idx * 3).applyMatrix4(group.matrixWorld);
            marker.quaternion.copy(camera.quaternion);
            marker.visible = true;
            placeCard(card, mouse.x, mouse.y);
            document.body.style.cursor = 'crosshair';
        } else {
            marker.visible = false;
            document.body.style.cursor = '';
            if (!reduceMotion) group.rotation.y += 0.0012;
        }
        if (k === 1 && wide && !teaser.done) tease(now);
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

// The caption, and the thread that ties it to the bead. It plays hot and cold as the
// cursor closes in, and settles into a plain name once the curve has been hovered.
function buildTeaser(form, hint) {
    const el = document.getElementById('math-hint');
    el.innerHTML = '<span class="mh-line"></span><span class="mh-how"></span>';
    const [line, how] = el.children;
    const byPhoto = !!el.closest('.portrait'); // beside the photo on the about page, under the object elsewhere
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'math-tether';
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<path/><circle r="5"/>';
    el.before(svg);
    const [path, bead] = svg.children;

    const say = (a, b) => { if (line.textContent !== a) { line.textContent = a; how.textContent = b; } };
    const teaser = {
        done: false,
        update(x, y, distance) {
            if (distance < 45) say('Hot. Don’t stop now.', 'touch the line');
            else if (distance < 130) say('Warmer…', 'keep going');
            else say(hint.line, 'hover the curve for my equations');
            const box = el.getBoundingClientRect();
            if (byPhoto) {
                const x0 = box.right + 12, y0 = box.top + box.height / 2;
                path.setAttribute('d', `M${x0} ${y0} Q${x} ${y0} ${x} ${y}`);
            } else {
                const x0 = box.left + box.width / 2, y0 = box.top - 8;
                path.setAttribute('d', `M${x0} ${y0} Q${x0} ${(y0 + y) / 2} ${x} ${y}`);
            }
            bead.setAttribute('cx', x);
            bead.setAttribute('cy', y);
            el.classList.add('on');
            svg.classList.add('on');
        },
        found() {
            if (teaser.done) return;
            teaser.done = true;
            svg.classList.remove('on');
            say(form.name, 'You found it. Trace the curve and watch the numbers.');
            el.classList.add('on');
        },
    };
    return teaser;
}

const tex = (s, display = false) => katex.renderToString(s, { displayMode: display, throwOnError: false });

function buildCard(card, form) {
    card.innerHTML = `
        <h2 class="mc-name">${form.name}</h2>
        <p class="mc-blurb">${form.blurb}</p>
        <div class="mc-eqs">${form.tex.map(t => tex(t, true)).join('')}</div>
        <div class="mc-row">${tex(form.params)}</div>
        <p class="mc-row mc-muted">${form.method}</p>
        <dl class="mc-facts">${form.facts.map(([k, val]) => `<dt>${k}</dt><dd>${tex(val)}</dd>`).join('')}</dl>
        <h3 class="mc-sub">At this point</h3>
        <dl class="mc-at"></dl>
        <h3 class="mc-sub">Color</h3>
        <div class="mc-row">${tex(form.scalarTex)}</div>
        <div class="mc-ramp"><span class="mc-tick"></span></div>
        <p class="mc-row mc-muted">${tex('c = \\operatorname{ramp}(s)')}, bronze through gold to champagne.</p>`;
}

function showCard(card, form, idx, s) {
    card.querySelector('.mc-at').innerHTML = form.at(idx).map(([k, val]) => `<dt>${tex(k)}</dt><dd>${val}</dd>`).join('')
        + `<dt>${tex('s')}</dt><dd>${s.toFixed(3)}</dd>`;
    card.querySelector('.mc-ramp').style.background = `linear-gradient(90deg, ${ramp().join(', ')})`;
    card.querySelector('.mc-tick').style.left = `${(s * 100).toFixed(1)}%`;
    card.hidden = false;
}

function placeCard(card, x, y) {
    const pad = 18, w = card.offsetWidth, h = card.offsetHeight;
    let left = x - w - pad, top = y - h / 2;
    if (left < pad) left = x + pad;
    top = Math.max(pad, Math.min(innerHeight - h - pad, top));
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

const formKey = document.body.dataset.form;
if (FORMS[formKey]) init(FORMS[formKey](), HINTS[formKey]);
