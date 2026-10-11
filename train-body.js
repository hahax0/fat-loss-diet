import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MODEL_URL = "./assets/models/human-muscles-light.glb";

const PART_COLORS = {
  chest: new THREE.Color(0xff3b3b),
  legs: new THREE.Color(0x55db9c),
  arms: new THREE.Color(0xffd731),
  back: new THREE.Color(0x5c4ade),
  waist: new THREE.Color(0xfb4903),
};

const ACTIVE_GLOW = new THREE.Color(0xff2a2a);
const ACTIVE_CORE = new THREE.Color(0xffcc33);

/**
 * @param {HTMLElement} mount
 * @param {{
 *   getState: () => { filled: Record<string, number>, activeId: string, cycle: number },
 *   initialGender?: 'male' | 'female',
 * }} api
 */
export function createTrainBody(mount, api) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 4.5, 10);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);
  renderer.domElement.style.cursor = "grab";
  renderer.domElement.addEventListener("pointerdown", () => {
    renderer.domElement.style.cursor = "grabbing";
  });
  renderer.domElement.addEventListener("pointerup", () => {
    renderer.domElement.style.cursor = "grab";
  });

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(1.35, 1.35, 3.1);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.95, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 1.7;
  controls.maxDistance = 5.5;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.72;
  controls.autoRotate = false;
  controls.update();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const ambient = new THREE.AmbientLight(0x6ec8ff, 0.35);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2.2, 4.5, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x4da2ff, 0.9);
  rim.position.set(-2.8, 1.8, -2.2);
  scene.add(rim);
  const fill = new THREE.PointLight(0x55db9c, 0.55, 8);
  fill.position.set(0, 0.4, 1.8);
  scene.add(fill);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 64),
    new THREE.MeshStandardMaterial({
      color: 0x101826,
      roughness: 0.35,
      metalness: 0.55,
      emissive: 0x12304a,
      emissiveIntensity: 0.35,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.62, 64),
    new THREE.MeshBasicMaterial({ color: 0x4da2ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01;
  scene.add(ring);

  const status = document.createElement("div");
  status.className = "body-mount__status";
  status.textContent = "正在加载解剖模型…";
  mount.appendChild(status);

  /** @type {THREE.Object3D | null} */
  let maleRoot = null;
  /** @type {THREE.Object3D | null} */
  let femaleRoot = null;
  /** @type {THREE.Object3D | null} */
  let activeRoot = null;
  /** @type {'male' | 'female'} */
  let gender = api.initialGender === "female" ? "female" : "male";
  /** @type {ReturnType<typeof makeHighlightMaterial>[]} */
  let highlightMats = [];

  let pulse = 0;
  let turnTween = 0;

  const loader = new GLTFLoader();
  loader.load(
    MODEL_URL,
    (gltf) => {
      maleRoot = gltf.scene;
      fitModel(maleRoot);
      femaleRoot = maleRoot.clone(true);
      applyFemaleProportions(femaleRoot);
      prepModel(maleRoot, "male");
      prepModel(femaleRoot, "female");

      scene.add(maleRoot);
      scene.add(femaleRoot);
      status.remove();
      setGender(gender);
      syncFromState();
    },
    (ev) => {
      if (!ev.total) return;
      status.textContent = `正在加载解剖模型… ${Math.round((ev.loaded / ev.total) * 100)}%`;
    },
    (err) => {
      console.error(err);
      status.textContent = "模型加载失败，请用本地服务打开页面后刷新";
    }
  );

  function prepModel(root, kind) {
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      // clone 后需各自一份材质，避免男女互相覆盖
      const mat = makeHighlightMaterial(kind);
      obj.material = mat;
      obj.raycast = () => {}; // 禁止点选模型，只由左侧驱动
      highlightMats.push(mat);
    });
  }

  function resize() {
    const w = mount.clientWidth;
    const h = mount.clientHeight;
    if (w < 2 || h < 2) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function syncFromState() {
    if (!highlightMats.length) return;
    const { filled, activeId, cycle } = api.getState();
    const intensities = {
      chest: (filled.chest || 0) / cycle,
      legs: (filled.legs || 0) / cycle,
      arms: (filled.arms || 0) / cycle,
      back: (filled.back || 0) / cycle,
      waist: (filled.waist || 0) / cycle,
    };
    highlightMats.forEach((mat) => {
      if (mat.userData.gender !== gender) return;
      mat.userData.setParts(intensities, activeId);
    });
  }

  /** 左侧操作时，模型做一次转向 + 脉冲反馈 */
  function reactToLeft() {
    pulse = 1;
    turnTween = 1;
    syncFromState();
  }

  function setGender(next) {
    if (next !== "male" && next !== "female") return;
    if (!maleRoot || !femaleRoot) {
      gender = next;
      return;
    }
    gender = next;
    maleRoot.visible = gender === "male";
    femaleRoot.visible = gender === "female";
    activeRoot = gender === "male" ? maleRoot : femaleRoot;

    ambient.color.set(gender === "female" ? 0xffc6e0 : 0x6ec8ff);
    rim.color.set(gender === "female" ? 0xe9ccff : 0x4da2ff);
    ring.material.color.set(gender === "female" ? 0xe9ccff : 0x4da2ff);
    fill.color.set(gender === "female" ? 0xff8fb8 : 0x55db9c);

    reactToLeft();
  }

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let raf = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    controls.update();

    if (activeRoot && !reduceMotion.matches) {
      if (turnTween > 0) {
        turnTween = Math.max(0, turnTween - 0.02);
        activeRoot.rotation.y = Math.sin((1 - turnTween) * Math.PI) * 0.55 * turnTween * 4;
      } else {
        activeRoot.rotation.y *= 0.9;
      }
      if (pulse > 0) {
        pulse = Math.max(0, pulse - 0.035);
        const s = 1 + pulse * 0.035;
        activeRoot.scale.setScalar(activeRoot.userData.baseScale * s);
      }
    }

    ring.rotation.z += gender === "female" ? 0.003 : 0.004;
    renderer.render(scene, camera);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();
  loop();

  return {
    syncFromState,
    reactToLeft,
    setGender,
    getGender: () => gender,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      pmrem.dispose();
      status.remove();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    },
  };
}

function fitModel(root) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  root.position.y += size.y / 2;
  const scale = 1.72 / size.y;
  root.scale.setScalar(scale);
  root.userData.baseScale = scale;
  root.updateMatrixWorld(true);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** 基于男模做女版体态：肩窄、腰细、髋宽、胸前微隆 */
function applyFemaleProportions(root) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    obj.geometry = obj.geometry.clone();
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      obj.localToWorld(v);

      const hip = smoothstep(0.72, 0.9, v.y) * smoothstep(1.12, 0.98, v.y);
      const waist = smoothstep(0.95, 1.05, v.y) * smoothstep(1.22, 1.1, v.y);
      const shoulder = smoothstep(1.18, 1.34, v.y) * smoothstep(1.56, 1.42, v.y);
      const thigh = smoothstep(0.45, 0.65, v.y) * smoothstep(0.9, 0.78, v.y);

      v.x *= 1 + hip * 0.2 - waist * 0.1 - shoulder * 0.14 + thigh * 0.06;

      // 胸前轮廓
      if (v.z > -0.02 && v.y > 1.18 && v.y < 1.4 && Math.abs(v.x) < 0.2) {
        const bx = 1 - Math.min(1, Math.abs(v.x) / 0.2);
        const by = smoothstep(1.18, 1.26, v.y) * smoothstep(1.4, 1.32, v.y);
        v.z += 0.05 * bx * by;
        v.x *= 1 + 0.04 * bx * by;
      }

      // 整体略收肩宽、略降身高观感
      v.x *= 0.96;
      v.y *= 0.97;

      obj.worldToLocal(v);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    obj.geometry.computeVertexNormals();
  });

  // 女模再拟合一次高度，脚底贴地
  const box = new THREE.Box3().setFromObject(root);
  root.position.y -= box.min.y;
  const size = box.getSize(new THREE.Vector3());
  const s = 1.66 / size.y;
  root.scale.multiplyScalar(s);
  root.userData.baseScale = (root.userData.baseScale || 1) * s;
  root.updateMatrixWorld(true);
}

function makeHighlightMaterial(gender) {
  const baseTint = gender === "female" ? 0xfff0f6 : 0xf2f6ff;
  const mat = new THREE.MeshPhysicalMaterial({
    color: baseTint,
    metalness: 0.05,
    roughness: gender === "female" ? 0.32 : 0.28,
    transmission: 0.72,
    thickness: 0.55,
    ior: 1.3,
    transparent: true,
    opacity: 0.92,
    envMapIntensity: 1.1,
    emissive: 0x000000,
    emissiveIntensity: 0,
    side: THREE.DoubleSide,
  });
  mat.userData.gender = gender;

  const state = {
    intensities: { chest: 0, legs: 0, arms: 0, back: 0, waist: 0 },
    activeId: "chest",
  };

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uChest = { value: 0 };
    shader.uniforms.uLegs = { value: 0 };
    shader.uniforms.uArms = { value: 0 };
    shader.uniforms.uBack = { value: 0 };
    shader.uniforms.uWaist = { value: 0 };
    shader.uniforms.uActive = { value: 0 };
    shader.uniforms.uColChest = { value: PART_COLORS.chest };
    shader.uniforms.uColLegs = { value: PART_COLORS.legs };
    shader.uniforms.uColArms = { value: PART_COLORS.arms };
    shader.uniforms.uColBack = { value: PART_COLORS.back };
    shader.uniforms.uColWaist = { value: PART_COLORS.waist };
    shader.uniforms.uActiveGlow = { value: ACTIVE_GLOW };
    shader.uniforms.uActiveCore = { value: ACTIVE_CORE };
    mat.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vBodyPos;`
      )
      .replace(
        "#include <project_vertex>",
        `vec4 bodyWorld = modelMatrix * vec4(transformed, 1.0);
        vBodyPos = bodyWorld.xyz;
        #include <project_vertex>`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vBodyPos;
        uniform float uChest;
        uniform float uLegs;
        uniform float uArms;
        uniform float uBack;
        uniform float uWaist;
        uniform float uActive;
        uniform vec3 uColChest;
        uniform vec3 uColLegs;
        uniform vec3 uColArms;
        uniform vec3 uColBack;
        uniform vec3 uColWaist;
        uniform vec3 uActiveGlow;
        uniform vec3 uActiveCore;

        float maskLegs(vec3 p){ return smoothstep(0.86, 0.72, p.y); }
        float maskWaist(vec3 p){ return smoothstep(0.74, 0.86, p.y) * smoothstep(1.12, 0.98, p.y); }
        float maskChest(vec3 p){ return smoothstep(1.00, 1.14, p.y) * smoothstep(1.52, 1.38, p.y) * smoothstep(-0.05, 0.04, p.z); }
        float maskBack(vec3 p){ return smoothstep(1.00, 1.14, p.y) * smoothstep(1.55, 1.40, p.y) * smoothstep(0.05, -0.02, p.z); }
        float maskArms(vec3 p){
          float side = smoothstep(0.16, 0.26, abs(p.x));
          float band = smoothstep(0.82, 0.96, p.y) * smoothstep(1.52, 1.36, p.y);
          return side * band;
        }
        `
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 p = vBodyPos;
        float mLegs = maskLegs(p);
        float mWaist = maskWaist(p);
        float mChest = maskChest(p);
        float mBack = maskBack(p);
        float mArms = maskArms(p);

        float wSum = mLegs + mWaist + mChest + mBack + mArms + 1e-4;
        mLegs /= wSum; mWaist /= wSum; mChest /= wSum; mBack /= wSum; mArms /= wSum;

        vec3 glowCol =
          uColLegs * (mLegs * uLegs) +
          uColWaist * (mWaist * uWaist) +
          uColChest * (mChest * uChest) +
          uColBack * (mBack * uBack) +
          uColArms * (mArms * uArms);

        float glowAmt = mLegs*uLegs + mWaist*uWaist + mChest*uChest + mBack*uBack + mArms*uArms;

        float aMask =
          (uActive < 0.5 ? mChest :
          uActive < 1.5 ? mLegs :
          uActive < 2.5 ? mArms :
          uActive < 3.5 ? mBack : mWaist);

        vec3 activeCol = mix(uActiveCore, uActiveGlow, 0.55 + 0.45 * sin(p.y * 18.0));
        totalEmissiveRadiance += glowCol * (0.55 + glowAmt * 1.4);
        totalEmissiveRadiance += activeCol * aMask * 1.85;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 1.0), 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, activeCol, aMask * 0.35);
        `
      );
  };

  mat.customProgramCacheKey = () => "train-anatomy-glow-" + gender + "-v2";

  mat.userData.setParts = (intensities, activeId) => {
    state.intensities = intensities;
    state.activeId = activeId;
    const sh = mat.userData.shader;
    if (!sh) return;
    sh.uniforms.uChest.value = intensities.chest;
    sh.uniforms.uLegs.value = intensities.legs;
    sh.uniforms.uArms.value = intensities.arms;
    sh.uniforms.uBack.value = intensities.back;
    sh.uniforms.uWaist.value = intensities.waist;
    const map = { chest: 0, legs: 1, arms: 2, back: 3, waist: 4 };
    sh.uniforms.uActive.value = map[activeId] ?? 0;
  };

  mat.userData.setParts(state.intensities, state.activeId);
  return mat;
}
