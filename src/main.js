import { createNoise2D } from 'simplex-noise';
import alea from 'alea';

import * as THREE from 'three';
import './style.css';

// Create the 3D world
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x151922);

// Create the camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(73, 75, 60);
camera.lookAt(0, 0, 0);

// Create the renderer
const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Create a cube
const geometry = new THREE.PlaneGeometry(
  100, 100, 100, 100
);
geometry.rotateX(-Math.PI / 2);
const seed = 'worldforge-002';
const noise2D = createNoise2D(alea(seed));

const vertices = geometry.attributes.position;

for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i);
  const z = vertices.getZ(i);

  const mountains = noise2D(x * 0.025, z * 0.025) * 12;
  const hills = noise2D(x * 0.05, z * 0.05) * 6;
  const details = noise2D(x * 0.1, z * 0.1) * 2;
  const height = mountains + hills + details;

  vertices.setY(i, height);
}
vertices.needsUpdate = true;
geometry.computeVertexNormals();

const colors = [];

const color = new THREE.Color();

for (let i = 0; i < vertices.count; i++) {
  const height = vertices.getY(i);
  if (height < -6) {
    color.set(0xd2b77b);
  }
  else if (height < 3) {
    color.set(0x759d45);
  }
  else if (height < 8) {
    color.set(0x85837e);
  }
  else {
    color.set(0xedf4fb);
  }
  colors.push(color.r, color.g, color.b);
}
geometry.setAttribute(
  'color',
  new THREE.Float32BufferAttribute(colors, 3)
);


const material = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  wireframe: false
});

const terrain = new THREE.Mesh(geometry, material);
scene.add(terrain);

// Add lighting
const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(3, 5, 4);

scene.add(light);
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

// Animate the cube
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

animate();