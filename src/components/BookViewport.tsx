import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Book3DAssembly } from '../three/BookModel';
import { createStudioDeskTexture } from '../three/bookTextures';
import { soundEngine } from '../three/soundEngine';
import { BindingFinishId, BookDocument, CameraPresetId } from '../types/book';

interface BookViewportProps {
  book: BookDocument;
  finishId: BindingFinishId;
  isOpen: boolean;
  spreadIndex: number;
  cameraPreset: CameraPresetId;
  cameraTrigger: number;
  onSpreadChange: (nextSpread: number) => void;
  onOpenChange: (open: boolean) => void;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  pov: { pos: [0.0, 2.18, 1.42], target: [0.0, 0.14, 0.05] },
  reading: { pos: [0.0, 3.35, 2.35], target: [0.0, 0.14, 0.08] },
  studio: { pos: [2.15, 2.65, 2.95], target: [0.0, 0.16, 0.0] },
  spine: { pos: [-2.85, 1.35, 1.85], target: [-0.25, 0.22, 0.0] },
  top: { pos: [0.0, 4.15, 0.42], target: [0.0, 0.1, 0.02] },
};

// Reusable module-scope math helpers (zero GC inside render loop)
const _targetCamPos = new THREE.Vector3();
const _targetCtrlPos = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

export function BookViewport({
  book,
  finishId,
  isOpen,
  spreadIndex,
  cameraPreset,
  cameraTrigger,
  onSpreadChange,
  onOpenChange,
}: BookViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const bookAssemblyRef = useRef<Book3DAssembly | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.studio.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.studio.target),
  });

  // Mutable callback refs so WebGL effect mounts once and stays stable
  const callbacksRef = useRef({ onSpreadChange, onOpenChange });
  callbacksRef.current = { onSpreadChange, onOpenChange };

  const stateRef = useRef({ isOpen, spreadIndex });
  stateRef.current = { isOpen, spreadIndex };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly from renderer string
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const bgHex = 0x13151a;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.055);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    camera.position.set(...CAMERA_PRESETS[cameraPreset].pos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS[cameraPreset].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.7;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0.12;

    // Mandatory Studio PMREM Environment Map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting Rig (1 shadow caster <= 3 limit)
    const hemiLight = new THREE.HemisphereLight(0xc2d4ea, 0x26201a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(2.8, 4.8, 2.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xaec6e8, 0.85);
    rimLight.position.set(-3.2, 2.4, -3.4);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfff7ea, 1.8, 3.6, 1.8);
      softbox.position.set(0, 3.9, 1.6);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Studio reading desk surface at y = 0
    const deskTex = createStudioDeskTexture(maxAnisotropy);
    const deskGeo = new THREE.CircleGeometry(14, 64);
    deskGeo.rotateX(-Math.PI / 2);
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex,
      color: 0x20232b,
      roughness: 0.78,
      metalness: 0.06,
    });
    const deskMesh = new THREE.Mesh(deskGeo, deskMat);
    deskMesh.receiveShadow = true;
    deskMesh.position.y = 0;
    scene.add(deskMesh);

    // Subtle brass inlay ring on reading table framing the book
    const ringGeo = new THREE.RingGeometry(2.68, 2.7, 72);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x736244,
      roughness: 0.45,
      metalness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.0015;
    scene.add(ringMesh);

    // Build 3D Book Assembly
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let keepAnimating = false;

        if (bookAssembly.update(delta)) {
          keepAnimating = true;
        }

        if (camTransitionRef.current.active) {
          const t = camTransitionRef.current;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, t.pos.x, 5.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, t.pos.y, 5.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, t.pos.z, 5.5, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, t.target.x, 5.5, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, t.target.y, 5.5, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, t.target.z, 5.5, delta);

          const distPos = camera.position.distanceTo(t.pos);
          const distTarget = controls.target.distanceTo(t.target);
          if (distPos < 0.008 && distTarget < 0.008) {
            camera.position.copy(t.pos);
            controls.target.copy(t.target);
            t.active = false;
          } else {
            keepAnimating = true;
          }
        }

        const controlsMoved = controls.update();
        if (controlsMoved && controls.enableDamping) {
          keepAnimating = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepAnimating) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    const bookAssembly = new Book3DAssembly(
      book,
      finishId,
      maxAnisotropy,
      requestRender,
    );
    bookAssembly.setOpen(stateRef.current.isOpen);
    bookAssembly.setSpread(stateRef.current.spreadIndex);
    bookAssemblyRef.current = bookAssembly;
    scene.add(bookAssembly.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Cancel scripted camera glide immediately when user manually orbits
    const onControlStart = () => {
      camTransitionRef.current.active = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Layer-1 Raycasting for direct click-to-flip on 3D pages
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const clickables = [
      bookAssembly.interactiveRightProxy,
      bookAssembly.interactiveLeftProxy,
    ];

    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moveDist > 7) return; // Was an orbit drag, not a click

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length === 0) return;

      const side = hits[0].object.userData.side as 'left' | 'right';
      const totalSheets = bookAssembly.getSheetCount();

      if (!stateRef.current.isOpen) {
        soundEngine.playCoverToggle(true);
        callbacksRef.current.onOpenChange(true);
        return;
      }

      if (side === 'right' && stateRef.current.spreadIndex < totalSheets) {
        soundEngine.playPageFlip('next');
        callbacksRef.current.onSpreadChange(stateRef.current.spreadIndex + 1);
      } else if (side === 'left' && stateRef.current.spreadIndex > 0) {
        soundEngine.playPageFlip('prev');
        callbacksRef.current.onSpreadChange(stateRef.current.spreadIndex - 1);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      bookAssembly.dispose();
      deskGeo.dispose();
      deskMat.dispose();
      deskTex.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      bookAssemblyRef.current = null;
      requestRenderRef.current = null;
    };
  }, []);

  // Sync BookDocument changes
  useEffect(() => {
    bookAssemblyRef.current?.setBookDocument(book);
    requestRenderRef.current?.();
  }, [book]);

  // Sync Finish changes
  useEffect(() => {
    bookAssemblyRef.current?.applyFinish(finishId);
    requestRenderRef.current?.();
  }, [finishId]);

  // Sync Open/Close & Spread index
  useEffect(() => {
    bookAssemblyRef.current?.setOpen(isOpen);
    requestRenderRef.current?.();
  }, [isOpen]);

  useEffect(() => {
    bookAssemblyRef.current?.setSpread(spreadIndex);
    requestRenderRef.current?.();
  }, [spreadIndex]);

  // Trigger smooth damped camera preset glide
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    _targetCamPos.set(...preset.pos);
    _targetCtrlPos.set(...preset.target);
    camTransitionRef.current.pos.copy(_targetCamPos);
    camTransitionRef.current.target.copy(_targetCtrlPos);
    camTransitionRef.current.active = true;
    requestRenderRef.current?.();
  }, [cameraPreset, cameraTrigger]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#13151a] text-[#e8e3d8] p-8">
        <div className="max-w-md text-center space-y-3 border border-white/10 bg-[#1a1d24] p-8 rounded-xl">
          <h2 className="font-display-serif text-2xl font-semibold">
            3D-Ansicht momentan nicht verfügbar
          </h2>
          <p className="text-sm text-[#a6a29a] leading-relaxed">
            Der WebGL-Kontext konnte nicht initialisiert werden. Bitte lade die Seite neu oder aktiviere Hardware-Beschleunigung im Browser.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative"
      aria-label="Interaktiver 3D-Buch-Viewport"
    />
  );
}
