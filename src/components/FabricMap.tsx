import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  GTA_MAPS,
  type MapEdition,
  buildBackMapCanvas,
  buildFrontMapCanvas,
  resolveDynamicZoneInfo,
} from '../utils/gtaMapDataAndTextures'

const MAP_W = 6.0
const MAP_H = 4.0
const SEG_X = 90
const SEG_Y = 60
const COLS = SEG_X + 1
const ROWS = SEG_Y + 1

const OFFICIAL_MEDIA = {
  gta6: {
    logoUrl: '/gta-assets/gta6-logo.svg',
    logoAlt: 'Grand Theft Auto VI Official Logo',
    cardThumbUrl: '/gta-assets/gta6-fob.jpg',
    wallpapers: [
      {
        id: 'balcony',
        label: 'Vice City Night',
        url: '/gta-assets/gta6-bg-3.jpg',
      },
      {
        id: 'collage',
        label: 'Official Key Art',
        url: '/gta-assets/gta6-bg-2.jpg',
      },
      {
        id: 'sunset',
        label: 'Leonida Sunset',
        url: '/gta-assets/gta6-bg-1.jpg',
      },
    ],
    regionBadge: 'STATE OF LEONIDA · VICE CITY',
  },
  gta5: {
    logoUrl: '/gta-assets/gta5-logo.png',
    logoAlt: 'Grand Theft Auto V Official Logo',
    cardThumbUrl: '/gta-assets/gta5-bg-raw.jpg',
    wallpapers: [
      {
        id: 'trio-map',
        label: 'Los Santos Gold Map',
        url: '/gta-assets/gta5-enhanced-hero.jpg',
      },
      {
        id: 'ls-raw',
        label: 'San Andreas Artwork',
        url: '/gta-assets/gta5-bg-raw.jpg',
      },
    ],
    regionBadge: 'SAN ANDREAS · LOS SANTOS',
  },
} as const

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function computeFoldedVertexPosition(
  x0: number,
  y0: number,
  unfoldProgress: number,
  out: THREE.Vector3,
) {
  const bottomUnfold = easeInOutCubic(smoothstep(0.0, 0.42, unfoldProgress))
  const rightUnfold = easeInOutCubic(smoothstep(0.36, 0.78, unfoldProgress))
  const leftUnfold = easeInOutCubic(smoothstep(0.52, 1.0, unfoldProgress))

  const angleLeft = (1 - leftUnfold) * Math.PI
  const angleRight = (1 - rightUnfold) * Math.PI
  const angleBottom = (1 - bottomUnfold) * Math.PI

  let x = x0
  let y = y0
  let z = 0

  const hingeRadiusLeft = 0.022
  const hingeRadiusRight = 0.042
  const hingeRadiusBottom = 0.068

  if (x < -1.0 && angleLeft > 0.0001) {
    const dist = -1.0 - x
    const softFactor = Math.min(1, dist / 0.12)
    const theta = angleLeft * softFactor
    x = -1.0 - dist * Math.cos(theta)
    z += dist * Math.sin(theta) + hingeRadiusLeft * (1 - Math.cos(theta)) * 0.5
    if (angleLeft > 1.5) {
      z = Math.max(z, 0.018 * softFactor)
    }
  }

  if (x0 > 1.0 && angleRight > 0.0001) {
    const dist = x0 - 1.0
    const softFactor = Math.min(1, dist / 0.12)
    const theta = angleRight * softFactor
    x = 1.0 + dist * Math.cos(theta)
    z += dist * Math.sin(theta) + hingeRadiusRight * (1 - Math.cos(theta)) * 0.5
    if (angleRight > 1.5) {
      z = Math.max(z, 0.036 * softFactor)
    }
  }

  if (y < 0.0 && angleBottom > 0.0001) {
    const distY = -y
    const softFactor = Math.min(1, distY / 0.14)
    const theta = angleBottom * softFactor
    const pivotZ = hingeRadiusBottom * 0.55

    const relZ = z - pivotZ
    y = -distY * Math.cos(theta) - relZ * Math.sin(theta)
    z = pivotZ + distY * Math.sin(theta) + relZ * Math.cos(theta)
  }

  const centerShiftY = -1.0 * (1 - bottomUnfold)
  y += centerShiftY

  if (unfoldProgress < 0.98) {
    const pillow =
      Math.sin(((x + 1) / 2) * Math.PI) *
      Math.sin(((y - centerShiftY) / 2) * Math.PI) *
      0.035 *
      (1 - unfoldProgress)
    z += Math.max(0, pillow)
  }

  out.set(x, y, z)
}

export function FabricMap() {
  const [edition, setEdition] = useState<MapEdition>('gta6')
  const [wallpaperIdx, setWallpaperIdx] = useState<number>(0)
  const [mapState, setMapState] = useState<
    'folded' | 'unfolding' | 'open' | 'folding'
  >('folded')

  const [pinUV, setPinUV] = useState<{ u: number; v: number }>({
    u: GTA_MAPS.gta6.locations[0].uvX,
    v: GTA_MAPS.gta6.locations[0].uvY,
  })
  const [isDraggingPin, setIsDraggingPin] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)

  const [pinScreenPos, setPinScreenPos] = useState<{
    x: number
    y: number
    visible: boolean
  }>({ x: 0, y: 0, visible: false })

  const liveZone = useMemo(
    () => resolveDynamicZoneInfo(edition, pinUV.u, pinUV.v),
    [edition, pinUV.u, pinUV.v],
  )

  const media = OFFICIAL_MEDIA[edition]
  const activeWallpaper =
    media.wallpapers[wallpaperIdx % media.wallpapers.length]

  const containerRef = useRef<HTMLDivElement | null>(null)
  const stateRef = useRef(mapState)
  stateRef.current = mapState

  const editionRef = useRef(edition)
  editionRef.current = edition

  const pinUVRef = useRef(pinUV)
  pinUVRef.current = pinUV

  const isDraggingPinRef = useRef(false)
  const pinGrabOffsetPxRef = useRef<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  })
  const pinScreenPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const cameraTargetRef = useRef<{ x: number; y: number; z: number }>({
    x: 0,
    y: 0,
    z: 6.35,
  })

  const unfoldRef = useRef(0)

  const frontMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const backMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  const switchEdition = useCallback((nextEd: MapEdition) => {
    setEdition(nextEd)
    setWallpaperIdx(0)
    const firstLoc = GTA_MAPS[nextEd].locations[0]
    setPinUV({ u: firstLoc.uvX, v: firstLoc.uvY })
    cameraTargetRef.current = { x: 0, y: 0, z: 6.35 }
  }, [])

  const triggerUnfold = useCallback(() => {
    if (stateRef.current === 'folded' || stateRef.current === 'folding') {
      setShowTooltip(false)
      cameraTargetRef.current = { x: 0, y: 0, z: 6.35 }
      setMapState('unfolding')
    }
  }, [])

  const triggerFold = useCallback(() => {
    if (stateRef.current === 'open' || stateRef.current === 'unfolding') {
      setShowTooltip(false)
      cameraTargetRef.current = { x: 0, y: 0, z: 6.35 }
      setMapState('folding')
    }
  }, [])

  const handlePinPointerDown = useCallback((e: React.PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (stateRef.current !== 'open') return
    pinGrabOffsetPxRef.current = {
      dx: pinScreenPosRef.current.x - e.clientX,
      dy: pinScreenPosRef.current.y - e.clientY,
    }
    isDraggingPinRef.current = true
    setIsDraggingPin(true)
    setShowTooltip(true)
  }, [])

  useEffect(() => {
    if (!frontMatRef.current || !backMatRef.current) return

    const frontCanvas = buildFrontMapCanvas(edition)
    const backCanvas = buildBackMapCanvasFixedOrientation(edition)

    const frontTex = new THREE.CanvasTexture(frontCanvas)
    frontTex.colorSpace = THREE.SRGBColorSpace
    frontTex.anisotropy = 8

    const backTex = new THREE.CanvasTexture(backCanvas)
    backTex.colorSpace = THREE.SRGBColorSpace
    backTex.wrapS = THREE.RepeatWrapping
    backTex.repeat.x = -1
    backTex.offset.x = 1
    backTex.anisotropy = 8

    frontMatRef.current.map?.dispose()
    backMatRef.current.map?.dispose()

    frontMatRef.current.map = frontTex
    backMatRef.current.map = backTex
    frontMatRef.current.needsUpdate = true
    backMatRef.current.needsUpdate = true
  }, [edition])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      50,
    )
    camera.position.set(0, 0, 6.35)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.38)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55)
    keyLight.position.set(-2.5, 4.2, 5.5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xdde6f0, 0.85)
    rimLight.position.set(4.0, -3.0, 3.2)
    scene.add(rimLight)

    const geometry = new THREE.PlaneGeometry(MAP_W, MAP_H, SEG_X, SEG_Y)

    const alphaCanvas = document.createElement('canvas')
    alphaCanvas.width = 512
    alphaCanvas.height = 342
    const aCtx = alphaCanvas.getContext('2d')!
    aCtx.fillStyle = '#000000'
    aCtx.fillRect(0, 0, 512, 342)
    aCtx.fillStyle = '#ffffff'
    aCtx.beginPath()
    aCtx.roundRect(2, 2, 508, 338, 18)
    aCtx.fill()
    const alphaTex = new THREE.CanvasTexture(alphaCanvas)

    const frontCanvas = buildFrontMapCanvas(editionRef.current)
    const frontTex = new THREE.CanvasTexture(frontCanvas)
    frontTex.colorSpace = THREE.SRGBColorSpace
    frontTex.anisotropy = 8

    const backCanvas = buildBackMapCanvasFixedOrientation(editionRef.current)
    const backTex = new THREE.CanvasTexture(backCanvas)
    backTex.colorSpace = THREE.SRGBColorSpace
    backTex.wrapS = THREE.RepeatWrapping
    backTex.repeat.x = -1
    backTex.offset.x = 1
    backTex.anisotropy = 8

    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      alphaMap: alphaTex,
      alphaTest: 0.3,
      side: THREE.FrontSide,
      roughness: 0.72,
      metalness: 0.06,
    })

    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      alphaMap: alphaTex,
      alphaTest: 0.3,
      side: THREE.BackSide,
      roughness: 0.76,
      metalness: 0.05,
    })

    frontMatRef.current = frontMat
    backMatRef.current = backMat

    const frontMesh = new THREE.Mesh(geometry, frontMat)
    const backMesh = new THREE.Mesh(geometry, backMat)
    scene.add(frontMesh)
    scene.add(backMesh)

    // Ombre portée plus profonde pour détacher nettement la carte en tissu de l'artwork officiel en arrière-plan
    const shadowGeo = new THREE.PlaneGeometry(MAP_W * 1.06, MAP_H * 1.06)
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.65,
    })
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat)
    shadowPlane.position.z = -0.2
    scene.add(shadowPlane)

    const totalVerts = COLS * ROWS
    const restX = new Float32Array(totalVerts)
    const restY = new Float32Array(totalVerts)
    const pos = new Float32Array(totalVerts * 3)
    const prevPos = new Float32Array(totalVerts * 3)

    const posAttr = geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < totalVerts; i++) {
      const x = posAttr.getX(i)
      const y = posAttr.getY(i)
      restX[i] = x
      restY[i] = y
      pos[i * 3] = x
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = 0
      prevPos[i * 3] = x
      prevPos[i * 3 + 1] = y
      prevPos[i * 3 + 2] = 0
    }

    interface Constraint {
      a: number
      b: number
      restDist: number
      stiffness: number
    }
    const constraints: Constraint[] = []
    const dxStep = MAP_W / SEG_X
    const dyStep = MAP_H / SEG_Y
    const diagStep = Math.hypot(dxStep, dyStep)

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c
        if (c + 1 < COLS) {
          constraints.push({
            a: idx,
            b: idx + 1,
            restDist: dxStep,
            stiffness: 0.92,
          })
        }
        if (r + 1 < ROWS) {
          constraints.push({
            a: idx,
            b: idx + COLS,
            restDist: dyStep,
            stiffness: 0.92,
          })
        }
        if (c + 1 < COLS && r + 1 < ROWS) {
          constraints.push({
            a: idx,
            b: idx + COLS + 1,
            restDist: diagStep,
            stiffness: 0.65,
          })
          constraints.push({
            a: idx + 1,
            b: idx + COLS,
            restDist: diagStep,
            stiffness: 0.65,
          })
        }
        if (c + 2 < COLS) {
          constraints.push({
            a: idx,
            b: idx + 2,
            restDist: dxStep * 2,
            stiffness: 0.42,
          })
        }
        if (r + 2 < ROWS) {
          constraints.push({
            a: idx,
            b: idx + COLS * 2,
            restDist: dyStep * 2,
            stiffness: 0.42,
          })
        }
      }
    }

    let clothInitialized = false
    const syncVerletToFlat = () => {
      for (let i = 0; i < totalVerts; i++) {
        pos[i * 3] = restX[i]
        pos[i * 3 + 1] = restY[i]
        pos[i * 3 + 2] = 0
        prevPos[i * 3] = restX[i]
        prevPos[i * 3 + 1] = restY[i]
        prevPos[i * 3 + 2] = 0
      }
      clothInitialized = true
    }

    const raycaster = new THREE.Raycaster()
    const pointerNDC = new THREE.Vector2()
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
    const planeIntersect = new THREE.Vector3()

    let grabbedVertexIdx = -1
    const grabTarget3D = new THREE.Vector3()
    let pointerDownScreen = { x: 0, y: 0 }

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (stateRef.current !== 'open') return

      updatePointerNDC(e.clientX, e.clientY)
      raycaster.setFromCamera(pointerNDC, camera)
      raycaster.ray.intersectPlane(dragPlane, planeIntersect)

      const curZ = cameraTargetRef.current.z
      const zoomDelta = e.deltaY * 0.0045
      const nextZ = Math.max(2.2, Math.min(6.35, curZ + zoomDelta))
      const zoomRatio = (6.35 - nextZ) / (6.35 - 2.2)

      if (zoomDelta < 0) {
        const targetX =
          cameraTargetRef.current.x +
          (planeIntersect.x - cameraTargetRef.current.x) * 0.18
        const targetY =
          cameraTargetRef.current.y +
          (planeIntersect.y - cameraTargetRef.current.y) * 0.18
        cameraTargetRef.current = {
          x: Math.max(-2.2 * zoomRatio, Math.min(2.2 * zoomRatio, targetX)),
          y: Math.max(-1.4 * zoomRatio, Math.min(1.4 * zoomRatio, targetY)),
          z: nextZ,
        }
      } else {
        cameraTargetRef.current = {
          x: cameraTargetRef.current.x * zoomRatio,
          y: cameraTargetRef.current.y * zoomRatio,
          z: nextZ,
        }
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownScreen = { x: e.clientX, y: e.clientY }
      updatePointerNDC(e.clientX, e.clientY)
      raycaster.setFromCamera(pointerNDC, camera)

      if (stateRef.current === 'folded') {
        const hits = raycaster.intersectObject(backMesh)
        const hitsFront = raycaster.intersectObject(frontMesh)
        if (hits.length > 0 || hitsFront.length > 0) {
          setMapState('unfolding')
        }
        return
      }

      if (stateRef.current !== 'open') return

      raycaster.ray.intersectPlane(dragPlane, planeIntersect)
      const hitX = planeIntersect.x
      const hitY = planeIntersect.y

      const curPinX = (pinUVRef.current.u - 0.5) * MAP_W
      const curPinY = (0.5 - pinUVRef.current.v) * MAP_H
      if (Math.hypot(hitX - curPinX, hitY - curPinY) < 0.22) {
        pinGrabOffsetPxRef.current = {
          dx: pinScreenPosRef.current.x - e.clientX,
          dy: pinScreenPosRef.current.y - e.clientY,
        }
        isDraggingPinRef.current = true
        setIsDraggingPin(true)
        setShowTooltip(true)
        renderer.domElement.style.cursor = 'grabbing'
        return
      }

      const insideMap =
        Math.abs(hitX) <= MAP_W * 0.52 && Math.abs(hitY) <= MAP_H * 0.52
      const nearOuterEdge =
        Math.abs(hitX) > MAP_W * 0.36 || Math.abs(hitY) > MAP_H * 0.36

      if (insideMap && nearOuterEdge) {
        let bestIdx = -1
        let bestDist = Infinity
        for (let i = 0; i < totalVerts; i++) {
          const d = Math.hypot(pos[i * 3] - hitX, pos[i * 3 + 1] - hitY)
          if (d < bestDist) {
            bestDist = d
            bestIdx = i
          }
        }
        if (bestIdx !== -1 && bestDist < 0.5) {
          grabbedVertexIdx = bestIdx
          grabTarget3D.set(hitX, hitY, 0.55)
          renderer.domElement.style.cursor = 'grabbing'
        }
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      updatePointerNDC(e.clientX, e.clientY)
      raycaster.setFromCamera(pointerNDC, camera)
      raycaster.ray.intersectPlane(dragPlane, planeIntersect)

      if (isDraggingPinRef.current && stateRef.current === 'open') {
        updatePointerNDC(
          e.clientX + pinGrabOffsetPxRef.current.dx,
          e.clientY + pinGrabOffsetPxRef.current.dy,
        )
        raycaster.setFromCamera(pointerNDC, camera)
        raycaster.ray.intersectPlane(dragPlane, planeIntersect)

        const clampedX = Math.max(
          -MAP_W * 0.485,
          Math.min(MAP_W * 0.485, planeIntersect.x),
        )
        const clampedY = Math.max(
          -MAP_H * 0.485,
          Math.min(MAP_H * 0.485, planeIntersect.y),
        )
        setPinUV({
          u: clampedX / MAP_W + 0.5,
          v: 0.5 - clampedY / MAP_H,
        })
        return
      }

      if (grabbedVertexIdx !== -1 && stateRef.current === 'open') {
        const origX = restX[grabbedVertexIdx]
        const origY = restY[grabbedVertexIdx]
        const pullDist = Math.hypot(
          planeIntersect.x - origX,
          planeIntersect.y - origY,
        )
        const liftZ = Math.min(1.15, 0.28 + pullDist * 0.48)
        grabTarget3D.set(planeIntersect.x, planeIntersect.y, liftZ)
        return
      }

      if (stateRef.current === 'folded') {
        const hits = raycaster.intersectObject(backMesh)
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default'
      } else if (stateRef.current === 'open') {
        const curPinX = (pinUVRef.current.u - 0.5) * MAP_W
        const curPinY = (0.5 - pinUVRef.current.v) * MAP_H
        const overPin =
          Math.hypot(planeIntersect.x - curPinX, planeIntersect.y - curPinY) < 0.24
        const insideMap =
          Math.abs(planeIntersect.x) <= MAP_W * 0.51 &&
          Math.abs(planeIntersect.y) <= MAP_H * 0.51
        const nearOuterEdge =
          Math.abs(planeIntersect.x) > MAP_W * 0.36 ||
          Math.abs(planeIntersect.y) > MAP_H * 0.36

        if (overPin || (insideMap && nearOuterEdge)) {
          renderer.domElement.style.cursor = 'grab'
        } else if (insideMap) {
          renderer.domElement.style.cursor = 'pointer'
        } else {
          renderer.domElement.style.cursor = 'default'
        }
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      const clickDist = Math.hypot(
        e.clientX - pointerDownScreen.x,
        e.clientY - pointerDownScreen.y,
      )

      if (isDraggingPinRef.current) {
        isDraggingPinRef.current = false
        setIsDraggingPin(false)
        renderer.domElement.style.cursor = 'grab'
        return
      }

      if (grabbedVertexIdx !== -1) {
        grabbedVertexIdx = -1
        renderer.domElement.style.cursor = 'grab'
      }

      if (clickDist < 6 && stateRef.current === 'open') {
        updatePointerNDC(e.clientX, e.clientY)
        raycaster.setFromCamera(pointerNDC, camera)
        raycaster.ray.intersectPlane(dragPlane, planeIntersect)

        const hitX = planeIntersect.x
        const hitY = planeIntersect.y
        if (Math.abs(hitX) <= MAP_W * 0.49 && Math.abs(hitY) <= MAP_H * 0.49) {
          setPinUV({
            u: hitX / MAP_W + 0.5,
            v: 0.5 - hitY / MAP_H,
          })
          setShowTooltip(true)
        }
      }
    }

    const domEl = renderer.domElement
    domEl.addEventListener('pointerdown', onPointerDown)
    domEl.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

    const onResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    let animId: number
    const tempVec = new THREE.Vector3()
    const projVec = new THREE.Vector3()
    let lastTime = performance.now()

    const animate = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000)
      lastTime = now

      const curState = stateRef.current

      const camTgt = cameraTargetRef.current
      camera.position.x += (camTgt.x - camera.position.x) * 0.14
      camera.position.y += (camTgt.y - camera.position.y) * 0.14
      camera.position.z += (camTgt.z - camera.position.z) * 0.14
      camera.lookAt(camera.position.x, camera.position.y, 0)

      if (
        curState === 'folded' ||
        curState === 'unfolding' ||
        curState === 'folding'
      ) {
        clothInitialized = false

        if (curState === 'unfolding') {
          unfoldRef.current = Math.min(1, unfoldRef.current + dt * 0.56)
          if (unfoldRef.current >= 1) {
            unfoldRef.current = 1
            setMapState('open')
          }
        } else if (curState === 'folding') {
          unfoldRef.current = Math.max(0, unfoldRef.current - dt * 0.65)
          if (unfoldRef.current <= 0) {
            unfoldRef.current = 0
            setMapState('folded')
          }
        }

        const uProg = unfoldRef.current
        for (let i = 0; i < totalVerts; i++) {
          computeFoldedVertexPosition(restX[i], restY[i], uProg, tempVec)
          posAttr.setXYZ(i, tempVec.x, tempVec.y, tempVec.z)
        }
        posAttr.needsUpdate = true
        geometry.computeVertexNormals()

        const wScale = 0.34 + 0.66 * smoothstep(0.38, 0.95, uProg)
        const hScale = 0.5 + 0.5 * smoothstep(0.0, 0.42, uProg)
        shadowPlane.scale.set(wScale, hScale, 1)
        shadowPlane.position.y = 0
      } else if (curState === 'open') {
        if (!clothInitialized) {
          syncVerletToFlat()
        }

        shadowPlane.scale.set(1, 1, 1)

        const damping = 0.9
        for (let i = 0; i < totalVerts; i++) {
          const ix = i * 3
          const iy = ix + 1
          const iz = ix + 2

          const vx = (pos[ix] - prevPos[ix]) * damping
          const vy = (pos[iy] - prevPos[iy]) * damping
          const vz = (pos[iz] - prevPos[iz]) * damping

          prevPos[ix] = pos[ix]
          prevPos[iy] = pos[iy]
          prevPos[iz] = pos[iz]

          const distFromCenter = Math.hypot(
            restX[i] / (MAP_W * 0.5),
            restY[i] / (MAP_H * 0.5),
          )
          const anchorFactor =
            grabbedVertexIdx !== -1
              ? Math.max(0.008, (1 - Math.min(1, distFromCenter)) * 0.14)
              : 0.085

          pos[ix] += vx + (restX[i] - pos[ix]) * anchorFactor
          pos[iy] += vy + (restY[i] - pos[iy]) * anchorFactor
          pos[iz] +=
            vz + (0 - pos[iz]) * (grabbedVertexIdx !== -1 ? 0.025 : 0.11)

          if (pos[iz] < 0) pos[iz] = 0
        }

        if (grabbedVertexIdx !== -1) {
          const gx0 = restX[grabbedVertexIdx]
          const gy0 = restY[grabbedVertexIdx]
          for (let i = 0; i < totalVerts; i++) {
            const dRest = Math.hypot(restX[i] - gx0, restY[i] - gy0)
            if (dRest < 0.45) {
              const w = Math.exp(-(dRest * dRest) / 0.08)
              const ix = i * 3
              pos[ix] +=
                (grabTarget3D.x + (restX[i] - gx0) * 0.35 - pos[ix]) * w * 0.85
              pos[ix + 1] +=
                (grabTarget3D.y + (restY[i] - gy0) * 0.35 - pos[ix + 1]) *
                w *
                0.85
              pos[ix + 2] += (grabTarget3D.z - pos[ix + 2]) * w * 0.85
            }
          }
        }

        for (let iter = 0; iter < 8; iter++) {
          for (let k = 0; k < constraints.length; k++) {
            const c = constraints[k]
            const ia = c.a * 3
            const ib = c.b * 3

            const dx = pos[ib] - pos[ia]
            const dy = pos[ib + 1] - pos[ia + 1]
            const dz = pos[ib + 2] - pos[ia + 2]
            const dist = Math.hypot(dx, dy, dz) || 0.0001
            const diff = ((dist - c.restDist) / dist) * 0.5 * c.stiffness

            const ox = dx * diff
            const oy = dy * diff
            const oz = dz * diff

            pos[ia] += ox
            pos[ia + 1] += oy
            pos[ia + 2] += oz

            pos[ib] -= ox
            pos[ib + 1] -= oy
            pos[ib + 2] -= oz
          }

          if (grabbedVertexIdx !== -1) {
            const ig = grabbedVertexIdx * 3
            pos[ig] = grabTarget3D.x
            pos[ig + 1] = grabTarget3D.y
            pos[ig + 2] = grabTarget3D.z

            const centerIdx =
              Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2)
            pos[centerIdx * 3] = restX[centerIdx]
            pos[centerIdx * 3 + 1] = restY[centerIdx]
            pos[centerIdx * 3 + 2] = 0
          }
        }

        for (let i = 0; i < totalVerts; i++) {
          const zVal = Math.max(0, pos[i * 3 + 2])
          posAttr.setXYZ(i, pos[i * 3], pos[i * 3 + 1], zVal)
        }
        posAttr.needsUpdate = true
        geometry.computeVertexNormals()
      }

      if (
        curState === 'open' ||
        (curState === 'unfolding' && unfoldRef.current > 0.78)
      ) {
        const u = Math.max(0, Math.min(1, pinUVRef.current.u))
        const v = Math.max(0, Math.min(1, pinUVRef.current.v))

        const fx = u * SEG_X
        const fy = v * SEG_Y
        const c0 = Math.min(COLS - 2, Math.floor(fx))
        const r0 = Math.min(ROWS - 2, Math.floor(fy))
        const tx = fx - c0
        const ty = fy - r0

        const i00 = r0 * COLS + c0
        const i10 = i00 + 1
        const i01 = (r0 + 1) * COLS + c0
        const i11 = i01 + 1

        const bilerp = (attr: THREE.BufferAttribute, comp: 'X' | 'Y' | 'Z') => {
          const get =
            comp === 'X'
              ? (k: number) => attr.getX(k)
              : comp === 'Y'
                ? (k: number) => attr.getY(k)
                : (k: number) => attr.getZ(k)
          const top = get(i00) * (1 - tx) + get(i10) * tx
          const bot = get(i01) * (1 - tx) + get(i11) * tx
          return top * (1 - ty) + bot * ty
        }

        projVec.set(
          bilerp(posAttr, 'X'),
          bilerp(posAttr, 'Y'),
          bilerp(posAttr, 'Z') + 0.03,
        )
        projVec.project(camera)

        const rect = renderer.domElement.getBoundingClientRect()
        const sx = rect.left + (projVec.x + 1) * 0.5 * rect.width
        const sy = rect.top + (-projVec.y + 1) * 0.5 * rect.height
        pinScreenPosRef.current = { x: sx, y: sy }
        setPinScreenPos({ x: sx, y: sy, visible: true })
      } else {
        setPinScreenPos((prev) =>
          prev.visible ? { ...prev, visible: false } : prev,
        )
      }

      renderer.render(scene, camera)
      animId = requestAnimationFrame(animate)
    }

    animId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animId)
      domEl.removeEventListener('pointerdown', onPointerDown)
      domEl.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('resize', onResize)
      geometry.dispose()
      frontMat.dispose()
      backMat.dispose()
      renderer.dispose()
      if (domEl.parentNode === container) {
        container.removeChild(domEl)
      }
    }
  }, [])

  const tooltipOffsetPercent =
    pinUV.u > 0.72 ? -75 : pinUV.u < 0.28 ? -15 : -42

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#07080a] text-zinc-100 select-none">
      {/* =====================================================================
          ARRIÈRE-PLAN OFFICIEL ROCKSTAR GAMES 4K (ARTWORKS & LOGOS OFFICIELS)
         ===================================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Artwork officiel plein écran en arrière-plan (4K Rockstar Games) */}
        <img
          key={activeWallpaper.url}
          src={activeWallpaper.url}
          alt=""
          className="h-full w-full scale-[1.03] object-cover opacity-35 transition-all duration-700"
        />

        {/* Vignettage cinématique progressif : laisse bien voir l'artwork officiel sur les côtés/coins tout en gardant un contraste profond derrière la carte au centre */}
        <div
          className="absolute inset-0"
          style={{
            background:
              mapState === 'folded'
                ? 'radial-gradient(circle at 50% 50%, rgba(8,9,12,0.72) 0%, rgba(8,9,12,0.52) 48%, rgba(8,9,12,0.78) 100%)'
                : 'radial-gradient(ellipse at 50% 50%, rgba(8,9,12,0.88) 0%, rgba(8,9,12,0.74) 48%, rgba(8,9,12,0.50) 85%, rgba(8,9,12,0.72) 100%)',
          }}
        />

        {/* Dégradés haut/bas pour fondre parfaitement les barres UI */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/85 to-transparent" />
      </div>

      {/* =====================================================================
          CANVAS 3D WEBGL DE LA CARTE EN TISSU
         ===================================================================== */}
      <div ref={containerRef} className="absolute inset-0 z-10 h-full w-full" />

      {/* =====================================================================
          HEADER OFFICIEL : LOGO ROCKSTAR GAMES + SWITCH GTA VI / GTA V + FOLD
         ===================================================================== */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-8 py-6">
        {/* Gauche : Vrai logo Rockstar Games + Sélecteur officiel GTA VI / GTA V */}
        <div className="pointer-events-auto flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-black/60 p-1.5 shadow-lg backdrop-blur-xl">
            <img
              src="/gta-assets/rockstar-logo.svg"
              alt="Rockstar Games"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="flex items-center gap-1 rounded-2xl border border-white/12 bg-black/65 p-1 shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => switchEdition('gta6')}
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-tight transition-all ${
                edition === 'gta6'
                  ? 'bg-white/15 text-white shadow-inner ring-1 ring-white/25'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              <img
                src="/gta-assets/gta6-logo.svg"
                alt="GTA VI"
                className="h-5 w-auto object-contain"
              />
              <span>Leonida</span>
            </button>

            <button
              type="button"
              onClick={() => switchEdition('gta5')}
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-tight transition-all ${
                edition === 'gta5'
                  ? 'bg-white/15 text-white shadow-inner ring-1 ring-white/25'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              <img
                src="/gta-assets/gta5-logo.png"
                alt="GTA V"
                className="h-5 w-auto object-contain"
              />
              <span>Los Santos</span>
            </button>
          </div>
        </div>

        {/* Droite : Sélecteur d'Artwork officiel d'arrière-plan + Bouton Fold */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          {/* Permet de changer l'artwork officiel Rockstar en fond */}
          <div className="hidden items-center gap-1 rounded-full border border-white/10 bg-black/60 p-1 backdrop-blur-xl md:flex">
            {media.wallpapers.map((wp, idx) => (
              <button
                key={wp.id}
                type="button"
                onClick={() => setWallpaperIdx(idx)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  wallpaperIdx % media.wallpapers.length === idx
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {wp.label}
              </button>
            ))}
          </div>

          {mapState !== 'folded' && (
            <button
              type="button"
              onClick={triggerFold}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/75 px-4 py-1.5 text-[13px] font-medium text-zinc-100 shadow-xl backdrop-blur-xl transition hover:border-white/30 hover:bg-zinc-900"
            >
              <svg
                className="h-3.5 w-3.5 opacity-85"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 3h6v6" />
                <path d="M9 21H3v-6" />
                <path d="M21 3l-7 7" />
                <path d="M3 21l7-7" />
              </svg>
              <span>Fold</span>
            </button>
          )}
        </div>
      </header>

      {/* Invitation sous la carte pliée */}
      {mapState === 'folded' && (
        <div
          onClick={triggerUnfold}
          className="pointer-events-auto absolute bottom-[18%] left-1/2 z-20 -translate-x-1/2 cursor-pointer rounded-full border border-white/10 bg-black/55 px-4 py-1.5 text-[13px] font-medium tracking-tight text-zinc-300 backdrop-blur-md transition hover:border-white/25 hover:text-white"
        >
          Click the map to unfold it
        </div>
      )}

      {/* =====================================================================
          FOOTER OFFICIEL EN BAS À GAUCHE & DROITE :
          - Gauche : Vrai grand Logo Officiel GTA VI / GTA V
          - Droite : Vignette Key Art Officiel + Localisation active
         ===================================================================== */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-8 py-6">
        {/* Coin Bas-Gauche : Vrai Logo Officiel Grand Theft Auto VI / V */}
        <div className="flex items-center gap-4">
          <img
            src={media.logoUrl}
            alt={media.logoAlt}
            className="h-14 w-auto object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.85)] sm:h-16"
          />
          <div className="hidden flex-col border-l border-white/15 pl-4 sm:flex">
            <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-zinc-400 uppercase">
              {media.regionBadge}
            </span>
            <span className="mt-0.5 text-sm font-medium text-zinc-100">
              {liveZone.name}
            </span>
          </div>
        </div>

        {/* Coin Bas-Droite : Carte miniature de l'édition officielle Rockstar */}
        <div className="pointer-events-auto hidden items-center gap-3 rounded-2xl border border-white/12 bg-black/65 p-2 pr-4 shadow-2xl backdrop-blur-xl sm:flex">
          <img
            src={media.cardThumbUrl}
            alt={media.logoAlt}
            className="h-11 w-9 rounded-lg object-cover shadow-md"
          />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-white">
              {edition === 'gta6'
                ? 'Grand Theft Auto VI'
                : 'Grand Theft Auto V'}
            </span>
            <span className="text-[11px] text-zinc-400">
              Official Fabric Touring Map
            </span>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          PIN 100% COLLÉ AU CURSEUR + BULLE DYNAMIQUE EN POSITION ABSOLUE
         ===================================================================== */}
      {pinScreenPos.visible && (
        <div
          style={{
            left: `${pinScreenPos.x}px`,
            top: `${pinScreenPos.y}px`,
          }}
          className="pointer-events-none absolute z-30 h-0 w-0"
        >
          {showTooltip && (
            <div
              style={{
                transform: `translate(${tooltipOffsetPercent}%, -100%)`,
              }}
              className="pointer-events-auto absolute -top-[38px] left-0 w-[260px] rounded-xl border border-white/12 bg-[#202226]/95 px-3.5 py-2.5 shadow-[0_18px_42px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-transform duration-150"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[13.5px] font-semibold tracking-tight text-white">
                  {liveZone.name}
                </h3>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowTooltip(false)
                  }}
                  className="cursor-pointer rounded-full p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <svg
                    className="h-3 w-3"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="mt-0.5 text-[11px] font-medium tabular-nums text-zinc-400">
                {liveZone.distanceText}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-snug text-zinc-200/90">
                {liveZone.description}
              </p>
            </div>
          )}

          <div
            onPointerDown={handlePinPointerDown}
            onClick={(e) => {
              e.stopPropagation()
              if (!isDraggingPin) {
                setShowTooltip((v) => !v)
              }
            }}
            className={`pointer-events-auto absolute bottom-0 left-0 -translate-x-1/2 cursor-grab active:cursor-grabbing transition-transform duration-75 ${
              isDraggingPin ? 'scale-112' : 'hover:scale-108'
            }`}
          >
            <svg
              width="24"
              height="31"
              viewBox="0 0 30 38"
              fill="none"
              className="block drop-shadow-[0_5px_10px_rgba(0,0,0,0.7)]"
            >
              <path
                d="M15 0C6.716 0 0 6.716 0 15c0 10.65 13.3 21.8 14.1 22.45a1.4 1.4 0 0 0 1.8 0C16.7 36.8 30 25.65 30 15 30 6.716 23.284 0 15 0Z"
                fill="#FFFFFF"
              />
              <circle cx="15" cy="14.5" r="5" fill="#18191B" />
            </svg>
          </div>
        </div>
      )}
    </div>
  )
}

function buildBackMapCanvasFixedOrientation(
  edition: MapEdition,
): HTMLCanvasElement {
  const base = buildBackMapCanvas(edition)
  const w = base.width
  const h = base.height
  const panelW = w / 3
  const panelH = h / 2

  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')!

  ctx.fillStyle = '#1b1c1f'
  ctx.fillRect(0, 0, w, h)

  ctx.drawImage(base, panelW, 0, panelW, h, 0, 0, panelW, h)
  ctx.drawImage(base, 0, 0, panelW, h, panelW * 2, 0, panelW, h)
  ctx.drawImage(base, panelW * 2, 0, panelW, panelH, panelW, 0, panelW, panelH)

  ctx.save()
  ctx.translate(panelW + panelW / 2, panelH + panelH / 2)
  ctx.scale(-1, -1)
  ctx.drawImage(
    base,
    panelW * 2,
    panelH,
    panelW,
    panelH,
    -panelW / 2,
    -panelH / 2,
    panelW,
    panelH,
  )
  ctx.restore()

  return out
}
