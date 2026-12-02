import * as THREE from 'three';
import { CarControls, ZoneInfo } from '../types.js';
import { sounds } from '../audio/soundEngine.js';

export const CHAT_ZONES: ZoneInfo[] = [
  {
    id: 'cupid-quad',
    name: "Cupid's Quad Gazebo",
    x: 0,
    z: -8,
    radius: 4.8,
    color: '#e11d48', // Vibrant Rose Red
    description: 'Heart of campus surrounded by blooming red roses'
  },
  {
    id: 'rose-garden',
    name: 'Rose Garden Pavilion',
    x: 24,
    z: 14,
    radius: 4.8,
    color: '#fb7185', // Soft Blush Rose
    description: 'Romantic glass gazebo by the Cherry Blossoms'
  },
  {
    id: 'starlight-arch',
    name: "Starlight Lovers' Arch",
    x: -24,
    z: 16,
    radius: 4.8,
    color: '#ffffff', // Pure Romance White
    description: 'Secluded starlight pavilion behind the Tech Hall'
  }
];

// Helper to create an extruded 3D Heart geometry
function create3DHeartGeometry(): THREE.BufferGeometry {
  const heartShape = new THREE.Shape();
  // Standard parametric heart curve centered at origin
  heartShape.moveTo(0, 0.4);
  heartShape.bezierCurveTo(0, 0.7, -0.6, 1.0, -1.0, 0.6);
  heartShape.bezierCurveTo(-1.4, 0.2, -1.2, -0.4, -0.6, -0.8);
  heartShape.bezierCurveTo(-0.3, -1.0, 0, -1.4, 0, -1.4);
  heartShape.bezierCurveTo(0, -1.4, 0.3, -1.0, 0.6, -0.8);
  heartShape.bezierCurveTo(1.2, -0.4, 1.4, 0.2, 1.0, 0.6);
  heartShape.bezierCurveTo(0.6, 1.0, 0, 0.7, 0, 0.4);

  const extrudeSettings = {
    depth: 0.5,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.15,
    bevelThickness: 0.15,
  };

  const geo = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
  geo.center();
  return geo;
}

export class CampusWorld {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private renderer: THREE.WebGLRenderer;
  private animationFrameId: number = 0;

  // Car entities & physics
  private carGroup: THREE.Group = new THREE.Group();
  private carBodyMesh: THREE.Mesh | null = null;
  private wheels: THREE.Mesh[] = [];
  private frontWheelPivots: THREE.Group[] = [];

  // Physics state
  private carPos = new THREE.Vector3(0, 0, 10);
  private carAngle = 0; // Yaw angle in radians
  private carSpeed = 0;
  private carSteer = 0;
  private carVy = 0;
  private carY = 0;
  private activeZoneId: string | null = null;

  // Visual effects
  private zoneMeshes: { group: THREE.Group; beacon: THREE.Mesh; ring: THREE.Mesh; zone: ZoneInfo }[] = [];
  private clockTowerClockHand: THREE.Mesh | null = null;
  private radarDish: THREE.Mesh | null = null;
  private floatingHeartGeo: THREE.BufferGeometry;

  // Callbacks
  public onZoneChange?: (zone: ZoneInfo | null) => void;
  public onInteractTrigger?: () => void;

  // Control state
  private controls: CarControls = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    drift: false,
    interact: false,
    reset: false
  };

  private carColor: string = '#e11d48';

  constructor(container: HTMLElement, carColor: string = '#e11d48') {
    this.container = container;
    this.carColor = carColor;
    this.floatingHeartGeo = create3DHeartGeometry();

    // 1. Scene setup with romantic deep burgundy night fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#22050f');
    this.scene.fog = new THREE.FogExp2('#22050f', 0.012);

    // 2. Camera setup: Bruno Simon-style orthographic isometric view
    const aspect = container.clientWidth / container.clientHeight;
    const d = 18;
    this.camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 1000);
    this.camera.position.set(24, 28, 24);
    this.camera.lookAt(0, 0, 0);

    // 3. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // 4. Lighting & Environment
    this.setupLighting();

    // 5. Build 3D Romantic Campus
    this.buildCampusEnvironment();

    // 6. Build Toy Car
    this.buildToyCar();

    // 7. Event listeners
    this.setupInputListeners();
    window.addEventListener('resize', this.onWindowResize);

    // 8. Start Loop
    this.animate = this.animate.bind(this);
    this.animationFrameId = requestAnimationFrame(this.animate);
  }

  public setCarColor(color: string) {
    this.carColor = color;
    if (this.carBodyMesh && this.carBodyMesh.material instanceof THREE.MeshStandardMaterial) {
      this.carBodyMesh.material.color.set(color);
    }
  }

  private setupLighting() {
    // Soft romantic rose-gold ambient skylight
    const ambientLight = new THREE.AmbientLight('#ffe4e6', 0.95);
    this.scene.add(ambientLight);

    // Warm Directional Sunlight with soft rose shadow
    const dirLight = new THREE.DirectionalLight('#fff1f2', 1.8);
    dirLight.position.set(35, 55, 30);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 150;

    const shadowDist = 45;
    dirLight.shadow.camera.left = -shadowDist;
    dirLight.shadow.camera.right = shadowDist;
    dirLight.shadow.camera.top = shadowDist;
    dirLight.shadow.camera.bottom = -shadowDist;
    dirLight.shadow.bias = -0.0005;
    this.scene.add(dirLight);

    // Soft Crimson fill light from opposite corner
    const fillLight = new THREE.DirectionalLight('#f43f5e', 0.8);
    fillLight.position.set(-30, 25, -20);
    this.scene.add(fillLight);
  }

  private buildCampusEnvironment() {
    // Ground Base: Romantic Deep Plum & Ruby Lawn
    const groundGeo = new THREE.PlaneGeometry(110, 110);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#2e0815',
      roughness: 0.85,
      metalness: 0.1
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Roads Circuit (Dark velvet asphalt with red kerbs & white zebra marks)
    this.buildRoads();

    // Lovers' Amphitheater
    this.buildAmphitheater();

    // College Landmarks (Pure white stone & rose accents)
    this.buildAdminClockTower();
    this.buildCentralLibrary();
    this.buildTechLabs();

    // Jump Ramps (Crimson & White)
    this.buildRamps();

    // Romantic Chat Lounges / Gazebos with Floating 3D Hearts
    this.buildChatLounges();

    // Cherry Blossoms & Romantic Streetlamps
    this.buildDecorations();
  }

  private buildRoads() {
    const roadMat = new THREE.MeshStandardMaterial({ color: '#16040a', roughness: 0.85 });
    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const kerbMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.5 }); // Crimson kerb

    const roadSegments = [
      { x: 0, z: 0, w: 70, h: 8 },
      { x: 0, z: 0, w: 8, h: 60 },
      { x: 0, z: 24, w: 60, h: 7 },
      { x: 0, z: -24, w: 60, h: 7 },
      { x: 26, z: 0, w: 7, h: 54 },
      { x: -26, z: 0, w: 7, h: 54 },
    ];

    roadSegments.forEach(r => {
      const roadGeo = new THREE.PlaneGeometry(r.w, r.h);
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(r.x, 0.02, r.z);
      road.receiveShadow = true;
      this.scene.add(road);

      // Red edge borders
      const kerb1 = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.15, 0.4), kerbMat);
      kerb1.position.set(r.x, 0.08, r.z - r.h / 2);
      this.scene.add(kerb1);

      const kerb2 = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.15, 0.4), kerbMat);
      kerb2.position.set(r.x, 0.08, r.z + r.h / 2);
      this.scene.add(kerb2);
    });

    // Dashed road white center stripes
    for (let x = -28; x <= 28; x += 6) {
      if (Math.abs(x) > 4) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.35), lineMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(x, 0.03, 0);
        this.scene.add(stripe);
      }
    }

    for (let z = -20; z <= 20; z += 6) {
      if (Math.abs(z) > 4) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3), lineMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(0, 0.03, z);
        this.scene.add(stripe);
      }
    }

    // Pedestrian zebra crossings in romantic pure white
    for (let i = -3; i <= 3; i += 0.9) {
      const zebra = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4.5), lineMat);
      zebra.rotation.x = -Math.PI / 2;
      zebra.position.set(6, 0.03, i);
      this.scene.add(zebra);
    }
  }

  private buildAdminClockTower() {
    const adminGroup = new THREE.Group();
    adminGroup.position.set(0, 0, -34);

    // Foundation steps in pure white marble
    const stepMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(26, 0.8, 14), stepMat);
    step1.position.y = 0.4;
    step1.castShadow = true;
    step1.receiveShadow = true;
    adminGroup.add(step1);

    // Main Hall in pristine white with crimson trim
    const hallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 11), hallMat);
    hall.position.y = 3.8;
    hall.castShadow = true;
    hall.receiveShadow = true;
    adminGroup.add(hall);

    // White Roman Columns
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#fff1f2', roughness: 0.25 });
    for (let px = -8; px <= 8; px += 4) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 6, 12), pillarMat);
      pillar.position.set(px, 3.8, 6.2);
      pillar.castShadow = true;
      adminGroup.add(pillar);
    }

    // Clock Tower Centerpiece with romantic rose trim
    const towerMat = new THREE.MeshStandardMaterial({ color: '#fff1f2', roughness: 0.3 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 10, 6), towerMat);
    tower.position.set(0, 11.5, 0);
    tower.castShadow = true;
    adminGroup.add(tower);

    // Clock Face in golden white
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 0.2, 16),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, emissive: '#fff1f2', emissiveIntensity: 0.3 })
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 13, 3.1);
    adminGroup.add(clockFace);

    // Clock Hands in Crimson Red
    const clockHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.8, 0.05),
      new THREE.MeshBasicMaterial({ color: '#e11d48' })
    );
    clockHand.position.set(0, 13.3, 3.25);
    adminGroup.add(clockHand);
    this.clockTowerClockHand = clockHand;

    // Spire in Romantic Rose Red
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 5, 4),
      new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.2, metalness: 0.3 })
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 18.5, 0);
    spire.castShadow = true;
    adminGroup.add(spire);

    // Entrance Signboard: "CAMPUS OF LOVE"
    const signMat = new THREE.MeshStandardMaterial({ color: '#be123c' });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 0.4), signMat);
    sign.position.set(0, 7.5, 6.2);
    adminGroup.add(sign);

    this.scene.add(adminGroup);
  }

  private buildCentralLibrary() {
    const libGroup = new THREE.Group();
    libGroup.position.set(34, 0, 0);
    libGroup.rotation.y = -Math.PI / 2;

    const marbleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
    const rubyGlassMat = new THREE.MeshStandardMaterial({
      color: '#f43f5e',
      roughness: 0.1,
      metalness: 0.6,
      transparent: true,
      opacity: 0.75
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(20, 1, 14), marbleMat);
    base.position.y = 0.5;
    base.receiveShadow = true;
    libGroup.add(base);

    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(18, 5, 12), rubyGlassMat);
    floor1.position.y = 3.5;
    floor1.castShadow = true;
    libGroup.add(floor1);

    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(15, 4, 10), marbleMat);
    floor2.position.y = 8;
    floor2.castShadow = true;
    libGroup.add(floor2);

    // Skylight Pyramid in Rose Glass
    const skylight = new THREE.Mesh(new THREE.ConeGeometry(4, 2.5, 4), rubyGlassMat);
    skylight.rotation.y = Math.PI / 4;
    skylight.position.set(0, 11, 0);
    libGroup.add(skylight);

    // Courtyard Open Love Letters Sculpture
    const bookMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 2.2), bookMat);
    leftPage.rotation.z = 0.3;
    leftPage.position.set(-0.8, 1.2, 7.5);
    libGroup.add(leftPage);

    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 2.2), bookMat);
    rightPage.rotation.z = -0.3;
    rightPage.position.set(0.8, 1.2, 7.5);
    libGroup.add(rightPage);

    this.scene.add(libGroup);
  }

  private buildTechLabs() {
    const techGroup = new THREE.Group();
    techGroup.position.set(-34, 0, 0);
    techGroup.rotation.y = Math.PI / 2;

    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.2 });

    const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 12), wallMat);
    hall.position.y = 3;
    hall.castShadow = true;
    hall.receiveShadow = true;
    techGroup.add(hall);

    // Solar panels with crimson frame
    const solarMat = new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.2, metalness: 0.7 });
    for (let sx = -7; sx <= 7; sx += 4.5) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 4), solarMat);
      panel.rotation.x = 0.25;
      panel.position.set(sx, 6.4, 0);
      techGroup.add(panel);
    }

    // Communication Mast / Heart Radar
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 8, 6), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    mast.position.set(8, 9, 3);
    techGroup.add(mast);

    const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.2, 0.5, 12), trimMat);
    dish.rotation.x = Math.PI / 3;
    dish.position.set(8, 12, 3);
    techGroup.add(dish);
    this.radarDish = dish;

    this.scene.add(techGroup);
  }

  private buildAmphitheater() {
    const amphiGroup = new THREE.Group();
    amphiGroup.position.set(0, 0, 28);

    const roseLawnMat = new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.85 }); // Deep ruby velvet lawn
    const whiteStoneMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });

    for (let tier = 0; tier < 3; tier++) {
      const r = 9 + tier * 2.5;
      const step = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, 0.45, 16, 1, false, 0, Math.PI),
        whiteStoneMat
      );
      step.position.y = 0.25 + tier * 0.45;
      step.rotation.y = Math.PI / 2;
      step.receiveShadow = true;
      amphiGroup.add(step);
    }

    // Center circular stage with Rose Flower Bed
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.3, 16), roseLawnMat);
    stage.position.y = 0.15;
    stage.receiveShadow = true;
    amphiGroup.add(stage);

    this.scene.add(amphiGroup);
  }

  private buildRamps() {
    const rampMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.4 }); // Passion Red ramp

    const ramp1 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.6, 6), rampMat);
    ramp1.rotation.x = -0.22;
    ramp1.position.set(14, 0.6, 20);
    ramp1.castShadow = true;
    ramp1.receiveShadow = true;
    this.scene.add(ramp1);

    const ramp2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.6, 6), rampMat);
    ramp2.rotation.x = 0.22;
    ramp2.position.set(-14, 0.6, -16);
    ramp2.castShadow = true;
    ramp2.receiveShadow = true;
    this.scene.add(ramp2);
  }

  private buildChatLounges() {
    CHAT_ZONES.forEach((zone) => {
      const loungeGroup = new THREE.Group();
      loungeGroup.position.set(zone.x, 0, zone.z);

      const color = new THREE.Color(zone.color);

      // White marble gazebo base
      const kioskBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 2.6, 0.4, 8),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })
      );
      kioskBase.position.y = 0.2;
      kioskBase.receiveShadow = true;
      loungeGroup.add(kioskBase);

      // Glowing Glass Columns with Rose Red tint
      const columnMat = new THREE.MeshStandardMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.85
      });

      for (let i = 0; i < 4; i++) {
        const colAngle = (i * Math.PI) / 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), columnMat);
        col.position.set(Math.cos(colAngle) * 1.8, 1.8, Math.sin(colAngle) * 1.8);
        col.castShadow = true;
        loungeGroup.add(col);
      }

      // Pure White Roof with Crimson Rim
      const roof = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.2, 0.4, 8),
        new THREE.MeshStandardMaterial({ color: '#fff1f2', roughness: 0.2 })
      );
      roof.position.y = 3.4;
      roof.castShadow = true;
      loungeGroup.add(roof);

      // HOLOGRAPHIC ROTATING 3D FLOATING HEART BEACON
      const heartMat = new THREE.MeshStandardMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.95,
        roughness: 0.1,
        metalness: 0.2
      });

      const heartMesh = new THREE.Mesh(this.floatingHeartGeo, heartMat);
      heartMesh.scale.set(0.9, 0.9, 0.9);
      heartMesh.position.y = 5.2;
      loungeGroup.add(heartMesh);

      // Outer white wireframe glow heart
      const wireframeHeart = new THREE.Mesh(
        this.floatingHeartGeo,
        new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true })
      );
      wireframeHeart.scale.set(1.08, 1.08, 1.08);
      heartMesh.add(wireframeHeart);

      // Glowing Ground Ring in Rose/White
      const ringGeo = new THREE.RingGeometry(zone.radius - 0.4, zone.radius, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      loungeGroup.add(ring);

      this.scene.add(loungeGroup);
      this.zoneMeshes.push({ group: loungeGroup, beacon: heartMesh, ring, zone });
    });
  }

  private buildDecorations() {
    // Romantic Cherry Blossom (Sakura) & White Flower Trees
    const treePositions = [
      { x: -14, z: -10, type: 'sakura' },
      { x: -18, z: -8, type: 'white_blossom' },
      { x: 14, z: -10, type: 'sakura' },
      { x: 18, z: -12, type: 'white_blossom' },
      { x: 16, z: 8, type: 'sakura' },
      { x: -16, z: 8, type: 'white_blossom' },
      { x: -12, z: 24, type: 'sakura' },
      { x: 12, z: 24, type: 'white_blossom' },
      { x: -32, z: -20, type: 'sakura' },
      { x: 32, z: -20, type: 'sakura' },
      { x: -32, z: 20, type: 'white_blossom' },
      { x: 32, z: 20, type: 'sakura' }
    ];

    const trunkMat = new THREE.MeshStandardMaterial({ color: '#571c26', roughness: 0.9 });
    const sakuraPink = new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.6 }); // Vibrant Rose
    const whiteBlossom = new THREE.MeshStandardMaterial({ color: '#fff1f2', roughness: 0.5 }); // Soft White

    treePositions.forEach(tp => {
      const tree = new THREE.Group();
      tree.position.set(tp.x, 0, tp.z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), trunkMat);
      trunk.position.y = 1;
      trunk.castShadow = true;
      tree.add(trunk);

      const leafMat = tp.type === 'sakura' ? sakuraPink : whiteBlossom;
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2 - i * 0.45, 1.8, 6), leafMat);
        cone.position.y = 2.2 + i * 1.1;
        cone.castShadow = true;
        tree.add(cone);
      }

      this.scene.add(tree);
    });

    // Romantic Red & White Street Lamps
    const lampPositions = [
      { x: -7, z: -5 },
      { x: 7, z: -5 },
      { x: -7, z: 12 },
      { x: 7, z: 12 },
      { x: 22, z: -7 },
      { x: -22, z: -7 }
    ];

    const poleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#fb7185',
      emissiveIntensity: 0.95
    });

    lampPositions.forEach(lp => {
      const lamp = new THREE.Group();
      lamp.position.set(lp.x, 0, lp.z);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), poleMat);
      pole.position.y = 2.1;
      pole.castShadow = true;
      lamp.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), poleMat);
      arm.position.set(0.4, 4.1, 0);
      lamp.add(arm);

      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.3, 8), bulbMat);
      bulb.position.set(0.8, 4.0, 0);
      lamp.add(bulb);

      this.scene.add(lamp);
    });
  }

  private buildToyCar() {
    this.carGroup = new THREE.Group();

    // Candy Apple Red or Valentine White toy car
    const carColor = new THREE.Color(this.carColor);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: carColor,
      roughness: 0.25,
      metalness: 0.3
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 3.2), bodyMat);
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.carGroup.add(chassis);
    this.carBodyMesh = chassis;

    // Pure White Roof / Cabin
    const cabinMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.2,
      metalness: 0.2
    });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.8), cabinMat);
    cabin.position.set(0, 0.95, -0.2);
    cabin.castShadow = true;
    this.carGroup.add(cabin);

    // Rose Tinted Windshield
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#fda4af',
      roughness: 0.1,
      metalness: 0.8
    });
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 0.1), glassMat);
    windshield.position.set(0, 0.95, 0.7);
    windshield.rotation.x = -0.3;
    this.carGroup.add(windshield);

    // Rear Spoiler in Passion Red
    const spoilerPost1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.1), bodyMat);
    spoilerPost1.position.set(-0.5, 0.9, -1.4);
    this.carGroup.add(spoilerPost1);

    const spoilerPost2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.1), bodyMat);
    spoilerPost2.position.set(0.5, 0.9, -1.4);
    this.carGroup.add(spoilerPost2);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.4), bodyMat);
    wing.position.set(0, 1.1, -1.4);
    wing.castShadow = true;
    this.carGroup.add(wing);

    // Headlights (Warm White Glow)
    const lightMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fff1f2',
      emissiveIntensity: 0.9
    });

    const leftLight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), lightMat);
    leftLight.position.set(-0.55, 0.55, 1.6);
    this.carGroup.add(leftLight);

    const rightLight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), lightMat);
    rightLight.position.set(0.55, 0.55, 1.6);
    this.carGroup.add(rightLight);

    // Taillights (Passionate Glowing Red)
    const tailMat = new THREE.MeshStandardMaterial({
      color: '#e11d48',
      emissive: '#e11d48',
      emissiveIntensity: 0.9
    });
    const leftTail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.1), tailMat);
    leftTail.position.set(-0.55, 0.55, -1.62);
    this.carGroup.add(leftTail);

    const rightTail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.1), tailMat);
    rightTail.position.set(0.55, 0.55, -1.62);
    this.carGroup.add(rightTail);

    // Wheels (Crisp white rims & rubber tires)
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1c030a', roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0.4 });

    const wheelPositions = [
      { x: -0.85, z: 1.0, isFront: true },
      { x: 0.85, z: 1.0, isFront: true },
      { x: -0.85, z: -1.0, isFront: false },
      { x: 0.85, z: -1.0, isFront: false },
    ];

    wheelPositions.forEach((wp) => {
      const wheelGroup = new THREE.Group();

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 12), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 8), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelGroup.add(rim);

      if (wp.isFront) {
        const pivot = new THREE.Group();
        pivot.position.set(wp.x, 0.38, wp.z);
        pivot.add(wheelGroup);
        this.carGroup.add(pivot);
        this.frontWheelPivots.push(pivot);
        this.wheels.push(tire);
      } else {
        wheelGroup.position.set(wp.x, 0.38, wp.z);
        this.carGroup.add(wheelGroup);
        this.wheels.push(tire);
      }
    });

    this.carGroup.position.copy(this.carPos);
    this.scene.add(this.carGroup);
  }

  private setupInputListeners() {
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.controls.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.controls.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.controls.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.controls.right = true;
          break;
        case 'Space':
          this.controls.drift = true;
          if (this.activeZoneId && this.onInteractTrigger) {
            this.onInteractTrigger();
          }
          break;
        case 'KeyE':
          if (this.activeZoneId && this.onInteractTrigger) {
            this.onInteractTrigger();
          }
          break;
        case 'KeyR':
          this.resetCar();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.controls.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.controls.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.controls.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.controls.right = false;
          break;
        case 'Space':
          this.controls.drift = false;
          break;
      }
    });
  }

  public resetCar() {
    this.carPos.set(0, 0, 10);
    this.carAngle = 0;
    this.carSpeed = 0;
    this.carVy = 0;
    this.carY = 0;
  }

  public teleportToZone(zoneId: string) {
    const zone = CHAT_ZONES.find(z => z.id === zoneId);
    if (zone) {
      this.carPos.set(zone.x, 0, zone.z + 2);
      this.carAngle = Math.PI;
      this.carSpeed = 0;
    }
  }

  private updateCarPhysics() {
    const maxSpeed = 0.38;
    const maxReverse = -0.18;
    const accel = 0.012;
    const brake = 0.02;
    const friction = 0.96;
    const steerSpeed = 0.045;

    if (this.controls.forward) {
      this.carSpeed = Math.min(this.carSpeed + accel, maxSpeed);
    } else if (this.controls.backward) {
      this.carSpeed = Math.max(this.carSpeed - brake, maxReverse);
    } else {
      this.carSpeed *= friction;
      if (Math.abs(this.carSpeed) < 0.001) this.carSpeed = 0;
    }

    const targetSteer = (this.controls.left ? 1 : 0) - (this.controls.right ? 1 : 0);
    this.carSteer += (targetSteer * 0.45 - this.carSteer) * 0.2;

    this.frontWheelPivots.forEach(pivot => {
      pivot.rotation.y = this.carSteer;
    });

    if (Math.abs(this.carSpeed) > 0.005) {
      const dir = this.carSpeed > 0 ? 1 : -1;
      const driftMult = this.controls.drift ? 1.6 : 1.0;
      this.carAngle += this.carSteer * steerSpeed * (this.carSpeed / maxSpeed) * dir * driftMult;
    }

    const forwardX = Math.sin(this.carAngle);
    const forwardZ = Math.cos(this.carAngle);

    this.carPos.x += forwardX * this.carSpeed;
    this.carPos.z += forwardZ * this.carSpeed;

    // Ramps
    const distRamp1 = Math.hypot(this.carPos.x - 14, this.carPos.z - 20);
    if (distRamp1 < 3.2 && this.carSpeed > 0.18) {
      this.carVy = 0.22;
    }

    const distRamp2 = Math.hypot(this.carPos.x + 14, this.carPos.z + 16);
    if (distRamp2 < 3.2 && this.carSpeed > 0.18) {
      this.carVy = 0.22;
    }

    if (this.carVy !== 0 || this.carY > 0) {
      this.carY += this.carVy;
      this.carVy -= 0.018;
      if (this.carY <= 0) {
        this.carY = 0;
        this.carVy = 0;
      }
    }

    const boundary = 46;
    if (Math.abs(this.carPos.x) > boundary) {
      this.carPos.x = Math.sign(this.carPos.x) * boundary;
      this.carSpeed *= -0.4;
    }
    if (Math.abs(this.carPos.z) > boundary) {
      this.carPos.z = Math.sign(this.carPos.z) * boundary;
      this.carSpeed *= -0.4;
    }

    this.wheels.forEach(wheel => {
      wheel.rotation.x += this.carSpeed * 3;
    });

    this.carGroup.position.set(this.carPos.x, this.carY, this.carPos.z);
    this.carGroup.rotation.y = this.carAngle;
    this.carGroup.rotation.z = -this.carSteer * 0.12 * (this.carSpeed / maxSpeed);
    this.carGroup.rotation.x = (this.controls.forward ? -0.05 : 0) + (this.controls.backward ? 0.08 : 0);

    sounds.updateEngine(this.carSpeed / maxSpeed, this.controls.forward);

    this.checkChatZones();
  }

  private checkChatZones() {
    let currentInZone: ZoneInfo | null = null;

    for (const zone of CHAT_ZONES) {
      const dist = Math.hypot(this.carPos.x - zone.x, this.carPos.z - zone.z);
      if (dist < zone.radius) {
        currentInZone = zone;
        break;
      }
    }

    if (currentInZone && currentInZone.id !== this.activeZoneId) {
      this.activeZoneId = currentInZone.id;
      sounds.playZoneChime();
      if (this.onZoneChange) this.onZoneChange(currentInZone);
    } else if (!currentInZone && this.activeZoneId !== null) {
      this.activeZoneId = null;
      if (this.onZoneChange) this.onZoneChange(null);
    }
  }

  private updateCamera() {
    const targetX = this.carPos.x + 24;
    const targetY = 28;
    const targetZ = this.carPos.z + 24;

    this.camera.position.x += (targetX - this.camera.position.x) * 0.08;
    this.camera.position.y += (targetY - this.camera.position.y) * 0.08;
    this.camera.position.z += (targetZ - this.camera.position.z) * 0.08;

    this.camera.lookAt(this.carPos.x, this.carPos.y, this.carPos.z);
  }

  private animate() {
    this.animationFrameId = requestAnimationFrame(this.animate);

    this.updateCarPhysics();
    this.updateCamera();

    // Rotate 3D Floating Hearts & Pulse Rings
    const time = performance.now() * 0.002;
    this.zoneMeshes.forEach(zm => {
      zm.beacon.rotation.y += 0.025;
      zm.beacon.position.y = 5.2 + Math.sin(time * 2.5) * 0.3;

      // Romantic heartbeat pulsing scale on the 3D heart
      const heartPulse = 0.9 + Math.abs(Math.sin(time * 3)) * 0.12;
      zm.beacon.scale.set(heartPulse, heartPulse, heartPulse);

      // Pulse ring scale
      const s = 1 + Math.sin(time * 3) * 0.06;
      zm.ring.scale.set(s, s, s);
    });

    if (this.clockTowerClockHand) {
      this.clockTowerClockHand.rotation.z -= 0.005;
    }
    if (this.radarDish) {
      this.radarDish.rotation.z += 0.015;
    }

    this.renderer.render(this.scene, this.camera);
  }

  private onWindowResize = () => {
    if (!this.container) return;
    const aspect = this.container.clientWidth / this.container.clientHeight;
    const d = 18;
    this.camera.left = -d * aspect;
    this.camera.right = d * aspect;
    this.camera.top = d;
    this.camera.bottom = -d;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  };

  public destroy() {
    cancelAnimationFrame(this.animationFrameId);
    window.removeEventListener('resize', this.onWindowResize);
    if (this.renderer && this.renderer.domElement) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
