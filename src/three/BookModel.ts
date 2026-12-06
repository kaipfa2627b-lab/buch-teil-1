import * as THREE from 'three';
import { BINDING_FINISHES } from '../data/presets';
import { BindingFinishId, BookDocument } from '../types/book';
import {
  createBindingBumpTexture,
  createContactShadowTexture,
  createCoverTexture,
  createEndpaperTexture,
  createPageEdgeTexture,
  createPageTexture,
} from './bookTextures';

export const BOOK_DIMS = {
  pageW: 1.66,
  pageH: 2.24,
  coverW: 1.76,
  coverH: 2.36,
  coverThickness: 0.056,
  blockThickness: 0.24,
  spineWidth: 0.36,
};

interface SheetRig {
  index: number;
  rectoMesh: THREE.Mesh;
  versoMesh: THREE.Mesh;
  rectoGeo: THREE.BufferGeometry;
  versoGeo: THREE.BufferGeometry;
  rectoMat: THREE.MeshStandardMaterial;
  versoMat: THREE.MeshStandardMaterial;
  progress: number;
  targetProgress: number;
  uCoords: Float32Array;
  vCoords: Float32Array;
}

const SEG_U = 26;
const SEG_V = 10;

function buildSheetGrid(isVerso: boolean): {
  geometry: THREE.BufferGeometry;
  uCoords: Float32Array;
  vCoords: Float32Array;
} {
  const cols = SEG_U + 1;
  const rows = SEG_V + 1;
  const count = cols * rows;

  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const uCoords = new Float32Array(count);
  const vCoords = new Float32Array(count);

  let ptr = 0;
  for (let iy = 0; iy < rows; iy++) {
    const vNorm = iy / SEG_V; // 0..1
    const v = vNorm - 0.5; // -0.5..0.5 (-Z top to +Z bottom)
    for (let ix = 0; ix < cols; ix++) {
      const u = ix / SEG_U; // 0..1 (spine to fore-edge)
      uCoords[ptr] = u;
      vCoords[ptr] = v;

      positions[ptr * 3] = u * BOOK_DIMS.pageW;
      positions[ptr * 3 + 1] = 0;
      positions[ptr * 3 + 2] = v * BOOK_DIMS.pageH;

      normals[ptr * 3] = 0;
      normals[ptr * 3 + 1] = isVerso ? -1 : 1;
      normals[ptr * 3 + 2] = 0;

      // Verso reads left-to-right when rotated 180deg around Z to the left side
      uvs[ptr * 2] = isVerso ? 1 - u : u;
      uvs[ptr * 2 + 1] = 1 - vNorm;
      ptr++;
    }
  }

  const indices: number[] = [];
  for (let iy = 0; iy < SEG_V; iy++) {
    for (let ix = 0; ix < SEG_U; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      if (!isVerso) {
        // Front face pointing +Y when flat on right
        indices.push(a, c, b, b, c, d);
      } else {
        // Opposite winding pointing -Y at p=0, becoming +Y when flipped to left
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return { geometry, uCoords, vCoords };
}

function createRoundedBoardGeometry(
  width: number,
  thickness: number,
  height: number,
): THREE.ExtrudeGeometry {
  const r = 0.04;
  const shape = new THREE.Shape();
  shape.moveTo(0, -height / 2 + r);
  shape.lineTo(0, height / 2 - r);
  shape.quadraticCurveTo(0, height / 2, r, height / 2);
  shape.lineTo(width - r, height / 2);
  shape.quadraticCurveTo(width, height / 2, width, height / 2 - r);
  shape.lineTo(width, -height / 2 + r);
  shape.quadraticCurveTo(width, -height / 2, width - r, -height / 2);
  shape.lineTo(r, -height / 2);
  shape.quadraticCurveTo(0, -height / 2, 0, -height / 2 + r);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    steps: 1,
  });

  // ExtrudeGeometry extrudes along +Z; rotate so board lies in XZ with thickness along Y
  extrude.rotateX(Math.PI / 2);
  extrude.translate(0, thickness / 2, 0);
  extrude.computeVertexNormals();
  return extrude;
}

export class Book3DAssembly {
  public readonly root = new THREE.Group();
  public readonly interactiveRightProxy: THREE.Mesh;
  public readonly interactiveLeftProxy: THREE.Mesh;

  private readonly bookPivot = new THREE.Group();
  private readonly frontCoverPivot = new THREE.Group();
  private readonly backCoverPivot = new THREE.Group();
  private readonly spineGroup = new THREE.Group();
  private readonly pagesGroup = new THREE.Group();

  private readonly leftStackMesh: THREE.Mesh;
  private readonly rightStackMesh: THREE.Mesh;
  private readonly ribbonMesh: THREE.Mesh;
  private readonly contactShadow: THREE.Mesh;

  private readonly coverOuterMat: THREE.MeshPhysicalMaterial;
  private readonly frontCoverPlateMat: THREE.MeshStandardMaterial;
  private readonly backCoverPlateMat: THREE.MeshStandardMaterial;
  private readonly spineMat: THREE.MeshPhysicalMaterial;
  private readonly endpaperMat: THREE.MeshStandardMaterial;
  private readonly metalCornerMat: THREE.MeshStandardMaterial;
  private readonly headbandMat: THREE.MeshStandardMaterial;
  private readonly ribbonMat: THREE.MeshStandardMaterial;
  private readonly pageEdgeMat: THREE.MeshStandardMaterial;

  private bumpTex: THREE.CanvasTexture | null = null;
  private frontCoverTex: THREE.CanvasTexture | null = null;
  private backCoverTex: THREE.CanvasTexture | null = null;
  private spineTex: THREE.CanvasTexture | null = null;
  private endpaperTex: THREE.CanvasTexture | null = null;
  private pageEdgeTex: THREE.CanvasTexture;
  private shadowTex: THREE.CanvasTexture;

  private sheets: SheetRig[] = [];
  private currentBook: BookDocument;
  private currentFinishId: BindingFinishId;
  private anisotropy: number;
  private onNeedsRender: () => void;

  public openAmount = 1;
  public targetOpenAmount = 1;
  public spreadIndex = 1; // 0 = before sheet 0, 1 = sheet 0 flipped (spread 1-2 open)

  constructor(
    initialBook: BookDocument,
    initialFinish: BindingFinishId,
    anisotropy: number,
    onNeedsRender: () => void,
  ) {
    this.currentBook = initialBook;
    this.currentFinishId = initialFinish;
    this.anisotropy = anisotropy;
    this.onNeedsRender = onNeedsRender;

    const finish = BINDING_FINISHES[initialFinish];

    // Materials with calibrated PBR roughness/metalness contrast
    this.coverOuterMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finish.coverColor),
      roughness: finish.roughness,
      metalness: finish.metalness,
      clearcoat: finish.grainType === 'leather' ? 0.16 : 0.04,
      clearcoatRoughness: 0.6,
      bumpScale: 0.012,
    });

    this.frontCoverPlateMat = new THREE.MeshStandardMaterial({
      roughness: finish.roughness * 0.92,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.backCoverPlateMat = new THREE.MeshStandardMaterial({
      roughness: finish.roughness * 0.92,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.spineMat = new THREE.MeshPhysicalMaterial({
      roughness: finish.roughness * 0.9,
      metalness: 0.1,
      clearcoat: finish.grainType === 'leather' ? 0.2 : 0.05,
      clearcoatRoughness: 0.55,
      bumpScale: 0.012,
    });

    this.endpaperMat = new THREE.MeshStandardMaterial({
      roughness: 0.88,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.metalCornerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c8a45d'),
      roughness: 0.26,
      metalness: 0.88,
    });

    this.headbandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9c3b3b'),
      roughness: 0.86,
      metalness: 0.02,
    });

    this.ribbonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(finish.ribbonColor),
      roughness: 0.52,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    this.pageEdgeTex = createPageEdgeTexture(anisotropy);
    this.pageEdgeMat = new THREE.MeshStandardMaterial({
      map: this.pageEdgeTex,
      color: new THREE.Color('#f2ead8'),
      roughness: 0.9,
      metalness: 0.0,
    });

    // Contact shadow plane on studio surface (y = 0.002 to avoid Z-fighting)
    this.shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(5.6, 4.2);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.set(0, 0.003, 0);
    this.root.add(this.contactShadow);

    this.root.add(this.bookPivot);

    // 1. Back Cover Assembly
    const boardGeo = createRoundedBoardGeometry(
      BOOK_DIMS.coverW,
      BOOK_DIMS.coverThickness,
      BOOK_DIMS.coverH,
    );
    const backBoard = new THREE.Mesh(boardGeo, this.coverOuterMat);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    this.backCoverPivot.add(backBoard);

    // Back cover outer art plate (faces -Y when open/closed)
    const plateGeo = new THREE.PlaneGeometry(
      BOOK_DIMS.coverW - 0.05,
      BOOK_DIMS.coverH - 0.05,
    );
    const backPlate = new THREE.Mesh(plateGeo, this.backCoverPlateMat);
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.set(
      BOOK_DIMS.coverW / 2,
      -BOOK_DIMS.coverThickness / 2 - 0.009,
      0,
    );
    this.backCoverPivot.add(backPlate);

    // Back endpaper (faces +Y)
    const endpaperGeo = new THREE.PlaneGeometry(
      BOOK_DIMS.coverW - 0.06,
      BOOK_DIMS.coverH - 0.06,
    );
    const backEndpaper = new THREE.Mesh(endpaperGeo, this.endpaperMat);
    backEndpaper.rotation.x = -Math.PI / 2;
    backEndpaper.position.set(
      BOOK_DIMS.coverW / 2 - 0.01,
      BOOK_DIMS.coverThickness / 2 + 0.009,
      0,
    );
    backEndpaper.receiveShadow = true;
    this.backCoverPivot.add(backEndpaper);

    this.addCornerAccents(this.backCoverPivot);
    this.backCoverPivot.position.set(0.015, BOOK_DIMS.coverThickness / 2 + 0.008, 0);
    this.bookPivot.add(this.backCoverPivot);

    // 2. Front Cover Assembly
    const frontBoard = new THREE.Mesh(boardGeo, this.coverOuterMat);
    frontBoard.castShadow = true;
    frontBoard.receiveShadow = true;
    this.frontCoverPivot.add(frontBoard);

    // Front cover outer artwork (faces +Y when closed; faces -Y when open!)
    const frontPlate = new THREE.Mesh(plateGeo, this.frontCoverPlateMat);
    frontPlate.rotation.x = -Math.PI / 2;
    frontPlate.position.set(
      BOOK_DIMS.coverW / 2,
      BOOK_DIMS.coverThickness / 2 + 0.009,
      0,
    );
    frontPlate.castShadow = true;
    frontPlate.receiveShadow = true;
    this.frontCoverPivot.add(frontPlate);

    // Front inner endpaper (faces -Y when closed; faces +Y when open!)
    const frontEndpaper = new THREE.Mesh(endpaperGeo, this.endpaperMat);
    frontEndpaper.rotation.x = Math.PI / 2;
    // Flip UV horizontally so inner side sits cleanly
    frontEndpaper.position.set(
      BOOK_DIMS.coverW / 2 - 0.01,
      -BOOK_DIMS.coverThickness / 2 - 0.009,
      0,
    );
    frontEndpaper.receiveShadow = true;
    this.frontCoverPivot.add(frontEndpaper);

    this.addCornerAccents(this.frontCoverPivot);
    this.bookPivot.add(this.frontCoverPivot);

    // 3. Curved Spine + 5 Raised Binding Ribs + Top/Bottom Woven Headbands
    const spineHeight = BOOK_DIMS.coverH;
    const spineArcGeo = new THREE.CylinderGeometry(
      BOOK_DIMS.spineWidth / 2,
      BOOK_DIMS.spineWidth / 2,
      spineHeight,
      20,
      1,
      true,
      Math.PI * 0.5,
      Math.PI,
    );
    // Cylinder axis is Y; rotate so axis is Z (along book height)
    spineArcGeo.rotateX(Math.PI / 2);
    const spineBody = new THREE.Mesh(spineArcGeo, this.spineMat);
    spineBody.scale.set(0.46, 1, 1);
    spineBody.castShadow = true;
    spineBody.receiveShadow = true;
    this.spineGroup.add(spineBody);

    // Inner spine backing strip
    const spineBackGeo = new THREE.BoxGeometry(0.036, BOOK_DIMS.spineWidth * 0.92, spineHeight);
    const spineBackMesh = new THREE.Mesh(spineBackGeo, this.coverOuterMat);
    spineBackMesh.position.set(0.012, 0, 0);
    spineBackMesh.castShadow = true;
    this.spineGroup.add(spineBackMesh);

    // 5 Raised Horizontal Spine Ribs (classic Renaissance binding bands)
    const ribGeo = new THREE.TorusGeometry(
      BOOK_DIMS.spineWidth * 0.24,
      0.014,
      8,
      16,
      Math.PI,
    );
    ribGeo.rotateZ(Math.PI / 2);
    const ribMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(finish.spineColor),
      roughness: Math.max(0.28, finish.roughness - 0.28),
      metalness: 0.14,
      clearcoat: 0.35,
    });
    [-0.78, -0.39, 0, 0.39, 0.78].forEach((zOff) => {
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.position.set(-0.025, 0, zOff);
      rib.scale.set(1.2, 1.5, 1);
      this.spineGroup.add(rib);
    });

    // Woven Headbands (Kapitalband top & bottom)
    const hbGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.28, 12);
    const topHb = new THREE.Mesh(hbGeo, this.headbandMat);
    topHb.rotation.z = Math.PI / 2;
    topHb.position.set(0.04, 0, -BOOK_DIMS.pageH / 2 + 0.015);
    const botHb = new THREE.Mesh(hbGeo, this.headbandMat);
    botHb.rotation.z = Math.PI / 2;
    botHb.position.set(0.04, 0, BOOK_DIMS.pageH / 2 - 0.015);
    this.spineGroup.add(topHb, botHb);

    this.bookPivot.add(this.spineGroup);

    // 4. Dynamic Left & Right Paper Stack Pedestals (show crisp paper edge thickness)
    const stackGeo = new THREE.BoxGeometry(BOOK_DIMS.pageW, 1, BOOK_DIMS.pageH);
    this.rightStackMesh = new THREE.Mesh(stackGeo, this.pageEdgeMat);
    this.rightStackMesh.castShadow = true;
    this.rightStackMesh.receiveShadow = true;
    this.leftStackMesh = new THREE.Mesh(stackGeo, this.pageEdgeMat);
    this.leftStackMesh.castShadow = true;
    this.leftStackMesh.receiveShadow = true;
    this.bookPivot.add(this.rightStackMesh, this.leftStackMesh);

    // 5. Ribbon Bookmark (draped silk curve emerging at bottom edge)
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.12, -BOOK_DIMS.pageH / 2 + 0.04),
      new THREE.Vector3(0.48, 0.16, -0.2),
      new THREE.Vector3(0.66, 0.14, BOOK_DIMS.pageH / 2 - 0.04),
      new THREE.Vector3(0.76, 0.05, BOOK_DIMS.pageH / 2 + 0.24),
      new THREE.Vector3(0.84, 0.018, BOOK_DIMS.pageH / 2 + 0.44),
    ]);
    const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 28, 0.014, 6, false);
    ribbonGeo.scale(1.8, 0.22, 1);
    this.ribbonMesh = new THREE.Mesh(ribbonGeo, this.ribbonMat);
    this.ribbonMesh.castShadow = true;
    this.bookPivot.add(this.ribbonMesh);

    this.bookPivot.add(this.pagesGroup);

    // 6. Invisible Click Raycast Proxies for Left & Right Pages (Layer 1 for fast raycasting)
    const proxyGeo = new THREE.PlaneGeometry(BOOK_DIMS.pageW + 0.1, BOOK_DIMS.pageH + 0.1);
    proxyGeo.rotateX(-Math.PI / 2);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

    this.interactiveRightProxy = new THREE.Mesh(proxyGeo, proxyMat);
    this.interactiveRightProxy.position.set(BOOK_DIMS.pageW / 2 + 0.04, 0.34, 0);
    this.interactiveRightProxy.layers.set(1);
    this.interactiveRightProxy.userData = { side: 'right' };

    this.interactiveLeftProxy = new THREE.Mesh(proxyGeo, proxyMat);
    this.interactiveLeftProxy.position.set(-BOOK_DIMS.pageW / 2 - 0.04, 0.34, 0);
    this.interactiveLeftProxy.layers.set(1);
    this.interactiveLeftProxy.userData = { side: 'left' };

    this.bookPivot.add(this.interactiveRightProxy, this.interactiveLeftProxy);

    // Apply initial materials & build page sheets
    this.applyFinish(initialFinish);
    this.setBookDocument(initialBook);
    this.update(0.016);
  }

  private addCornerAccents(parent: THREE.Group) {
    const cornerGeo = new THREE.BoxGeometry(0.11, BOOK_DIMS.coverThickness + 0.022, 0.11);
    const topRight = new THREE.Mesh(cornerGeo, this.metalCornerMat);
    topRight.position.set(
      BOOK_DIMS.coverW - 0.052,
      0,
      -BOOK_DIMS.coverH / 2 + 0.052,
    );
    const botRight = new THREE.Mesh(cornerGeo, this.metalCornerMat);
    botRight.position.set(
      BOOK_DIMS.coverW - 0.052,
      0,
      BOOK_DIMS.coverH / 2 - 0.052,
    );
    parent.add(topRight, botRight);
  }

  public applyFinish(finishId: BindingFinishId) {
    this.currentFinishId = finishId;
    const finish = BINDING_FINISHES[finishId];

    this.bumpTex?.dispose();
    this.bumpTex = createBindingBumpTexture(finish.grainType, this.anisotropy);

    this.coverOuterMat.color.set(finish.coverColor);
    this.coverOuterMat.roughness = finish.roughness;
    this.coverOuterMat.metalness = finish.metalness;
    this.coverOuterMat.clearcoat = finish.grainType === 'leather' ? 0.18 : 0.04;
    this.coverOuterMat.bumpMap = this.bumpTex;
    this.coverOuterMat.needsUpdate = true;

    this.spineMat.roughness = finish.roughness * 0.9;
    this.spineMat.bumpMap = this.bumpTex;
    this.spineMat.clearcoat = finish.grainType === 'leather' ? 0.22 : 0.05;

    this.ribbonMat.color.set(finish.ribbonColor);

    this.endpaperTex?.dispose();
    this.endpaperTex = createEndpaperTexture(finish, this.anisotropy);
    this.endpaperMat.map = this.endpaperTex;
    this.endpaperMat.needsUpdate = true;

    this.rebuildCoverTextures();
    this.onNeedsRender();
  }

  private rebuildCoverTextures() {
    const finish = BINDING_FINISHES[this.currentFinishId];

    this.frontCoverTex?.dispose();
    this.frontCoverTex = createCoverTexture(
      this.currentBook,
      finish,
      'front',
      this.anisotropy,
      this.onNeedsRender,
    );
    this.frontCoverPlateMat.map = this.frontCoverTex;
    this.frontCoverPlateMat.needsUpdate = true;

    this.backCoverTex?.dispose();
    this.backCoverTex = createCoverTexture(
      this.currentBook,
      finish,
      'back',
      this.anisotropy,
      this.onNeedsRender,
    );
    this.backCoverPlateMat.map = this.backCoverTex;
    this.backCoverPlateMat.needsUpdate = true;

    this.spineTex?.dispose();
    this.spineTex = createCoverTexture(
      this.currentBook,
      finish,
      'spine',
      this.anisotropy,
      this.onNeedsRender,
    );
    this.spineMat.map = this.spineTex;
    this.spineMat.needsUpdate = true;
  }

  public setBookDocument(book: BookDocument) {
    this.currentBook = book;
    this.rebuildCoverTextures();

    // Dispose old page meshes
    for (const s of this.sheets) {
      this.pagesGroup.remove(s.rectoMesh, s.versoMesh);
      s.rectoGeo.dispose();
      s.versoGeo.dispose();
      s.rectoMat.map?.dispose();
      s.versoMat.map?.dispose();
      s.rectoMat.dispose();
      s.versoMat.dispose();
    }
    this.sheets = [];

    // Ensure at least 2 pages and even count
    const pages = [...book.pages];
    if (pages.length === 0) {
      pages.push({ id: 'fallback-1', body: '' }, { id: 'fallback-2', body: '' });
    } else if (pages.length % 2 !== 0) {
      pages.push({
        id: 'fallback-end',
        runningHeader: 'FINIS',
        body: '',
        quote: 'Ende der Ausgabe',
      });
    }

    const totalPages = pages.length;
    const sheetCount = Math.ceil(totalPages / 2);

    // Keep current spread valid
    this.spreadIndex = THREE.MathUtils.clamp(this.spreadIndex, 0, sheetCount);

    for (let i = 0; i < sheetCount; i++) {
      const rectoData = pages[i * 2];
      const versoData = pages[i * 2 + 1];

      const rectoTex = createPageTexture(
        rectoData,
        i * 2 + 1,
        totalPages,
        false,
        this.anisotropy,
        this.onNeedsRender,
      );
      const versoTex = createPageTexture(
        versoData,
        i * 2 + 2,
        totalPages,
        true,
        this.anisotropy,
        this.onNeedsRender,
      );

      const rectoMat = new THREE.MeshStandardMaterial({
        map: rectoTex,
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.FrontSide,
      });
      const versoMat = new THREE.MeshStandardMaterial({
        map: versoTex,
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.FrontSide,
      });

      const rectoBuilt = buildSheetGrid(false);
      const versoBuilt = buildSheetGrid(true);

      const rectoMesh = new THREE.Mesh(rectoBuilt.geometry, rectoMat);
      const versoMesh = new THREE.Mesh(versoBuilt.geometry, versoMat);
      rectoMesh.castShadow = true;
      rectoMesh.receiveShadow = true;
      versoMesh.castShadow = true;
      versoMesh.receiveShadow = true;

      this.pagesGroup.add(rectoMesh, versoMesh);

      const initialP = i < this.spreadIndex ? 1 : 0;
      this.sheets.push({
        index: i,
        rectoMesh,
        versoMesh,
        rectoGeo: rectoBuilt.geometry,
        versoGeo: versoBuilt.geometry,
        rectoMat,
        versoMat,
        progress: initialP,
        targetProgress: initialP,
        uCoords: rectoBuilt.uCoords,
        vCoords: rectoBuilt.vCoords,
      });
    }

    this.deformAllSheets();
    this.onNeedsRender();
  }

  public getSheetCount(): number {
    return this.sheets.length;
  }

  public setOpen(open: boolean) {
    this.targetOpenAmount = open ? 1 : 0;
    this.onNeedsRender();
  }

  public setSpread(index: number) {
    this.spreadIndex = THREE.MathUtils.clamp(index, 0, this.sheets.length);
    for (const s of this.sheets) {
      s.targetProgress = s.index < this.spreadIndex ? 1 : 0;
    }
    this.onNeedsRender();
  }

  public nextSpread(): boolean {
    if (this.targetOpenAmount < 0.5) {
      this.setOpen(true);
      return true;
    }
    if (this.spreadIndex < this.sheets.length) {
      this.setSpread(this.spreadIndex + 1);
      return true;
    }
    return false;
  }

  public prevSpread(): boolean {
    if (this.targetOpenAmount < 0.5) {
      this.setOpen(true);
      return true;
    }
    if (this.spreadIndex > 0) {
      this.setSpread(this.spreadIndex - 1);
      return true;
    }
    return false;
  }

  /**
   * Advances spring/damped open/close and curved page-turn kinematics.
   * Returns true while animations are still settling so on-demand renderer keeps drawing.
   */
  public update(delta: number): boolean {
    let active = false;
    const dt = Math.min(delta, 0.05);

    const openDiff = Math.abs(this.targetOpenAmount - this.openAmount);
    if (openDiff > 0.0005) {
      this.openAmount = THREE.MathUtils.damp(
        this.openAmount,
        this.targetOpenAmount,
        6.5,
        dt,
      );
      active = true;
    } else {
      this.openAmount = this.targetOpenAmount;
    }

    // Center the book horizontally whether closed (shifted left) or open (spine at 0)
    const closedCenterOffset = -BOOK_DIMS.coverW * 0.5;
    this.bookPivot.position.x = THREE.MathUtils.lerp(
      closedCenterOffset,
      0,
      this.openAmount,
    );

    // Contact shadow widens gracefully as book opens
    const shadowScaleX = THREE.MathUtils.lerp(0.68, 1.08, this.openAmount);
    this.contactShadow.scale.set(shadowScaleX, 1, 1);

    // Front cover hinge kinematics
    const closedTopY =
      BOOK_DIMS.coverThickness * 1.5 + BOOK_DIMS.blockThickness + 0.015;
    const openFlatY = BOOK_DIMS.coverThickness * 0.5 + 0.008;
    const arcLift = Math.sin(this.openAmount * Math.PI) * 0.04;

    this.frontCoverPivot.position.set(
      THREE.MathUtils.lerp(0.015, -0.015, this.openAmount),
      THREE.MathUtils.lerp(closedTopY, openFlatY, this.openAmount) + arcLift,
      0,
    );
    this.frontCoverPivot.rotation.z = this.openAmount * Math.PI;

    // Spine kinematics (upright when closed -> cradling gutter when open)
    const closedSpineY =
      BOOK_DIMS.coverThickness + BOOK_DIMS.blockThickness * 0.5 + 0.01;
    this.spineGroup.position.set(
      0,
      THREE.MathUtils.lerp(closedSpineY, openFlatY - 0.01, this.openAmount),
      0,
    );
    this.spineGroup.rotation.z = THREE.MathUtils.lerp(
      0,
      Math.PI / 2,
      this.openAmount,
    );

    // Ribbon stays visible when open, tucks subtly inside when closed
    this.ribbonMesh.visible = this.openAmount > 0.25;
    this.ribbonMesh.scale.setScalar(
      THREE.MathUtils.clamp((this.openAmount - 0.25) / 0.75, 0.01, 1),
    );

    // Update each sheet's flip progress
    let anySheetMoved = false;
    for (const s of this.sheets) {
      // Stagger slightly so multi-page jumps fan gracefully like a deck
      const effectiveTarget =
        this.openAmount < 0.75 ? 0 : s.targetProgress;
      const diff = Math.abs(effectiveTarget - s.progress);
      if (diff > 0.0006) {
        s.progress = THREE.MathUtils.damp(s.progress, effectiveTarget, 5.8, dt);
        anySheetMoved = true;
        active = true;
      } else {
        s.progress = effectiveTarget;
      }
    }

    if (active || anySheetMoved) {
      this.deformAllSheets();
    }

    // Update left & right page block wedge thickness
    const sheetCount = Math.max(this.sheets.length, 1);
    let flippedCount = 0;
    for (const s of this.sheets) {
      flippedCount += s.progress;
    }
    const rightRatio = Math.max(0.08, (sheetCount - flippedCount) / sheetCount);
    const leftRatio = Math.max(0.08, flippedCount / sheetCount) * this.openAmount;

    const rightThick = BOOK_DIMS.blockThickness * 0.85 * rightRatio;
    this.rightStackMesh.scale.set(1, rightThick, 1);
    this.rightStackMesh.position.set(
      BOOK_DIMS.pageW / 2 + 0.03,
      BOOK_DIMS.coverThickness + rightThick / 2 + 0.008,
      0,
    );

    const leftThick = BOOK_DIMS.blockThickness * 0.85 * leftRatio;
    this.leftStackMesh.visible = this.openAmount > 0.15;
    this.leftStackMesh.scale.set(1, Math.max(0.005, leftThick), 1);
    this.leftStackMesh.position.set(
      -BOOK_DIMS.pageW / 2 - 0.03,
      BOOK_DIMS.coverThickness + leftThick / 2 + 0.008,
      0,
    );

    return active;
  }

  private deformAllSheets() {
    const sheetCount = Math.max(this.sheets.length, 1);
    const totalStackH = BOOK_DIMS.blockThickness * 0.85;
    const perSheetH = totalStackH / sheetCount;
    const basePageY = BOOK_DIMS.coverThickness + 0.014;

    for (const s of this.sheets) {
      const p = s.progress;
      const yRight = basePageY + totalStackH * ((sheetCount - s.index) / sheetCount);
      const yLeft =
        basePageY +
        totalStackH * ((s.index + 1) / sheetCount) * this.openAmount;

      const rectoPos = s.rectoGeo.attributes.position as THREE.BufferAttribute;
      const versoPos = s.versoGeo.attributes.position as THREE.BufferAttribute;
      const count = rectoPos.count;

      const sinP = Math.sin(Math.PI * p);
      const yBase = THREE.MathUtils.lerp(yRight, yLeft, p);
      const gutterArchAmp = 0.068 * this.openAmount;
      const dynamicCurlAmp = 0.17 * sinP;
      const spineXOffset = 0.03 * (1 - sinP) * (p < 0.5 ? 1 : -1);

      for (let k = 0; k < count; k++) {
        const u = s.uCoords[k];
        const v = s.vCoords[k]; // -0.5..0.5

        // Diagonal corner lead: outer lower corner turns slightly ahead for realistic paper curl
        const cornerPhase = (u * 0.15 + (v + 0.5) * 0.08) * sinP;
        const pLocal = THREE.MathUtils.clamp(
          p + (p < 0.5 ? cornerPhase : -cornerPhase) * 0.65,
          0,
          1,
        );
        const theta = pLocal * Math.PI;

        const r = u * BOOK_DIMS.pageW;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        // Resting arch out of gutter + mid-flight paper wave
        const arch = Math.sin(u * Math.PI);
        const curlNormalOffset = arch * dynamicCurlAmp;

        const cx =
          spineXOffset + r * cosT - curlNormalOffset * sinT;
        const cy =
          yBase +
          r * sinT +
          arch * gutterArchAmp +
          curlNormalOffset * cosT +
          perSheetH * 0.15;
        const cz = v * BOOK_DIMS.pageH;

        // Sheet normal to separate Recto (+0.0014) and Verso (-0.0014) with zero Z-fighting
        const nx = -sinT;
        const ny = cosT;

        rectoPos.setXYZ(k, cx + nx * 0.0014, cy + ny * 0.0014, cz);
        versoPos.setXYZ(k, cx - nx * 0.0014, cy - ny * 0.0014, cz);
      }

      rectoPos.needsUpdate = true;
      versoPos.needsUpdate = true;
      s.rectoGeo.computeVertexNormals();
      s.versoGeo.computeVertexNormals();
    }
  }

  public dispose() {
    this.bumpTex?.dispose();
    this.frontCoverTex?.dispose();
    this.backCoverTex?.dispose();
    this.spineTex?.dispose();
    this.endpaperTex?.dispose();
    this.pageEdgeTex.dispose();
    this.shadowTex.dispose();

    for (const s of this.sheets) {
      s.rectoGeo.dispose();
      s.versoGeo.dispose();
      s.rectoMat.map?.dispose();
      s.versoMat.map?.dispose();
      s.rectoMat.dispose();
      s.versoMat.dispose();
    }

    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  }
}
