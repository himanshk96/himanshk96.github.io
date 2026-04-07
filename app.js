// Mathematical Background Animation using Three.js

const container = document.getElementById('canvas-container');

// Scene Setup
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05050a, 0.001);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 120;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// Mathematics: Parametric Geometry (Torus Knot / Mobius inspired)
// We will create a field of mathematical particles

const particleCount = 15000;
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3);

// Color palette
const color1 = new THREE.Color(0x6b00ff); // Accent purplish
const color2 = new THREE.Color(0x00f0ff); // Cyan
const color3 = new THREE.Color(0xff0055); // Pinkish red

for (let i = 0; i < particleCount; i++) {
    // Initial random distribution (will be constrained in animation)
    const t = Math.random() * Math.PI * 2;
    const p = Math.random() * Math.PI * 2;
    const r = 40 + Math.random() * 20;

    // A Torus-like shape formula initially
    const x = (r + 10 * Math.cos(p)) * Math.cos(t);
    const y = (r + 10 * Math.cos(p)) * Math.sin(t);
    const z = 10 * Math.sin(p);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    // Mix colors based on position
    const mixedColor = color1.clone().lerp(color2, Math.random());
    if (Math.random() > 0.8) mixedColor.lerp(color3, Math.random());

    colors[i * 3] = mixedColor.r;
    colors[i * 3 + 1] = mixedColor.g;
    colors[i * 3 + 2] = mixedColor.b;
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

// Create Particle Material
const material = new THREE.PointsMaterial({
    size: 0.4,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
});

const particleSystem = new THREE.Points(geometry, material);
scene.add(particleSystem);

// Add some floating mathematical lines (Icosahedron edges)
const icosahedronGeo = new THREE.IcosahedronGeometry(60, 2);
const wireframeMat = new THREE.LineBasicMaterial({ 
    color: 0x6b00ff, 
    transparent: true, 
    opacity: 0.1 
});
const wireframe = new THREE.LineSegments(
    new THREE.WireframeGeometry(icosahedronGeo), 
    wireframeMat
);
scene.add(wireframe);

// Interaction
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;
const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX) * 0.05;
    mouseY = (event.clientY - windowHalfY) * 0.05;
});

// Animation Loop
let time = 0;

function animate() {
    requestAnimationFrame(animate);
    
    time += 0.002;

    // Smooth camera mouse follow
    targetX = mouseX * 0.5;
    targetY = mouseY * 0.5;
    camera.position.x += (targetX - camera.position.x) * 0.02;
    camera.position.y += (-targetY - camera.position.y) * 0.02;
    camera.lookAt(scene.position);

    // Mathematical continuous transformation of particles
    const positions = particleSystem.geometry.attributes.position.array;
    
    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        
        // Calculate a complex mathematical fluid flow / parametric transformation
        // Using sine and cosine waves combined with time
        const x = positions[i3];
        const y = positions[i3 + 1];
        const z = positions[i3 + 2];

        // Apply a subtle mathematical rotation and wave field
        // Lissajous curve influence
        const waveX = Math.sin(time + y * 0.05) * 0.1;
        const waveY = Math.cos(time + x * 0.05) * 0.1;
        const waveZ = Math.sin(time + z * 0.05) * 0.1;

        positions[i3] += waveX;
        positions[i3 + 1] += waveY;
        positions[i3 + 2] += waveZ;
    }
    
    particleSystem.geometry.attributes.position.needsUpdate = true;

    // Rotate system overall
    particleSystem.rotation.x = time * 0.2;
    particleSystem.rotation.y = time * 0.3;

    wireframe.rotation.x = -time * 0.1;
    wireframe.rotation.y = -time * 0.15;

    renderer.render(scene, camera);
}

// Window Resize Handling
window.addEventListener('resize', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    
    renderer.setSize(width, height);
});

// Start Animation
animate();
