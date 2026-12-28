import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { createNoise2D } from 'simplex-noise';
import alea from 'alea';

import * as THREE from 'three';
import './style.css';

// Create the 3D world
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb4d8ef);
scene.fog = new THREE.Fog(
  0xb4d8ef,
  80,
  220
);
const worldGroup = new THREE.Group();
scene.add(worldGroup);
let currentTerrainMaterial;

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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const controls = new OrbitControls(
  camera,
  renderer.domElement
);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 25;
controls.maxDistance = 220;
controls.maxPolarAngle = Math.PI / 2;

function generateWorld(seed, mountainHeight) {

  worldGroup.traverse((object) => {

    if (object.isMesh) {
      object.geometry.dispose();
      object.material.dispose();

      if (object.isInstancedMesh) {
        object.dispose();
      }
    }
  });

  worldGroup.clear();

  const noise2D = createNoise2D(alea(seed));

  const geometry = new THREE.PlaneGeometry(
    100, 100, 100, 100
  );
  geometry.rotateX(-Math.PI / 2);



  const vertices = geometry.attributes.position;

  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const z = vertices.getZ(i);

    const mountains = noise2D(x * 0.025, z * 0.025) * mountainHeight;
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
    // color:0x529447,
    wireframe: false
  });

  currentTerrainMaterial = material;

  material.wireframe =
    document.getElementById('wireframe').checked;

  const terrain = new THREE.Mesh(geometry, material);
  worldGroup.add(terrain);
  const waterGeometry = new THREE.PlaneGeometry(100, 100);

  waterGeometry.rotateX(-Math.PI / 2);
  const waterMaterial = new THREE.MeshStandardMaterial({
    color: 0x168ac7,
    transparent: true,
    opacity: 0.75,
    roughness: 0.25,
    metalness: 0.1
  });
  const water = new THREE.Mesh(
    waterGeometry,
    waterMaterial
  );
  water.position.y = -5;
  worldGroup.add(water);
  const trunkGeometry = new THREE.CylinderGeometry(
    0.12, 0.18, 1.5, 6
  );
  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x79513c
  });
  const leafGeometry = new THREE.ConeGeometry(
    0.8, 2, 8
  );
  const leafMaterial = new THREE.MeshStandardMaterial({
    color: 0x245c32
  });
  const treePositions = [];

  for (let i = 0; i < vertices.count; i++) {

    const x = vertices.getX(i);
    const y = vertices.getY(i);
    const z = vertices.getZ(i);

    if (y > Math.max(-6, water.position.y + 0.3)
      && y < 3) {

      treePositions.push({ x, y, z });
    }
  }
  const random = alea(seed + '-forest');

  const treeCount = Math.min(
    500, treePositions.length
  );

  const trunks = new THREE.InstancedMesh(
    trunkGeometry, trunkMaterial, treeCount
  );

  const leaves = new THREE.InstancedMesh(
    leafGeometry, leafMaterial, treeCount
  );

  const dummy = new THREE.Object3D();

  for (let i = 0; i < treeCount; i++) {

    const index = Math.floor(
      random() * treePositions.length
    );

    const point = treePositions[index];

    treePositions.splice(index, 1);

    const size = 0.7 + random() * 0.8;

    // Position the tree trunk
    dummy.position.set(
      point.x,
      point.y + 0.75 * size,
      point.z
    );

    dummy.scale.setScalar(size);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);

    // Position the tree leaves
    dummy.position.set(
      point.x,
      point.y + 2 * size,
      point.z
    );

    dummy.updateMatrix();

    leaves.setMatrixAt(i, dummy.matrix);
  }

  trunks.instanceMatrix.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;

  worldGroup.add(trunks);
  worldGroup.add(leaves);
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  trunks.castShadow = true;
  leaves.castShadow = true;
}

//sunlight
const light = new THREE.DirectionalLight(
  0xffedd5, 3.5
);
light.position.set(50, 80, 30);
scene.add(light);
light.castShadow = true;
light.shadow.mapSize.set(1024, 1024);
light.shadow.camera.left = -75;
light.shadow.camera.right = 75;
light.shadow.camera.top = 75;
light.shadow.camera.bottom = -75;
light.shadow.camera.near = 1;
light.shadow.camera.far = 200;
light.shadow.normalBias = 0.1;
light.shadow.camera.updateProjectionMatrix();

//Natural environment lightning
const ambientLight = new THREE.HemisphereLight(
  0xc5e5ff,
  0x73654b,
  1
);
scene.add(ambientLight);
const sunGeometry = new THREE.SphereGeometry(
  6, 32, 32
);
const sunMaterial = new THREE.MeshBasicMaterial({
  color: 0xffe9a3,
  fog: false
});
const sun = new THREE.Mesh(
  sunGeometry,
  sunMaterial
);
sun.position.set(-50, 50, -70);
scene.add(sun);
light.position.copy(sun.position);

const sunlightSlider = document.getElementById('sunlight');

sunlightSlider.addEventListener('input', () => {
  light.intensity = Number(sunlightSlider.value);
});
const wireframeToggle = document.getElementById('wireframe');
wireframeToggle.addEventListener('change', () => {
  currentTerrainMaterial.wireframe = wireframeToggle.checked;
});

const seedInput = document.getElementById('seed');

const heightInput =
  document.getElementById('mountain-height');

const generateButton =
  document.getElementById('generate-world');

function regenerate() {

  const seed = seedInput.value;

  const mountainHeight = Number(heightInput.value);

  generateWorld(seed, mountainHeight);
}

generateButton.addEventListener('click', regenerate);

heightInput.addEventListener('input', () => {
  document.getElementById('height-value').textContent =
    heightInput.value;
});

heightInput.addEventListener('change', regenerate);

regenerate();

window.addEventListener('resize', () => {
  camera.aspect =
    window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});
// Animate the cube
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();