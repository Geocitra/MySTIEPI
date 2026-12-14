import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { Panorama360Hud, type ProjectedHotspot } from './Panorama360Hud';
import { clamp, computeBasis, degToRad, FRAG_SRC, VERT_SRC } from './panorama360Shaders';

export interface PanoramaHotspot {
  id: string;
  yawDeg: number;
  pitchDeg: number;
  label: string;
  targetSpotId: string;
}

interface Panorama360ViewerProps {
  imageUrl: string;
  title: string;
  tag: string;
  description: string;
  hotspots?: PanoramaHotspot[];
  initialYawDeg?: number;
  onSelectHotspot?: (targetSpotId: string) => void;
}

export function Panorama360Viewer({
  imageUrl,
  title,
  tag,
  description,
  hotspots = [],
  initialYawDeg = 0,
  onSelectHotspot,
}: Panorama360ViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const yawRef = useRef<number>(degToRad(initialYawDeg));
  const pitchRef = useRef<number>(0);
  const fovRef = useRef<number>(72);

  const draggingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [autoRotate, setAutoRotate] = useState(false);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const [webglSupported, setWebglSupported] = useState(true);
  const [loadingTex, setLoadingTex] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);

  const hotspotsRef = useRef(hotspots);
  hotspotsRef.current = hotspots;

  // Reset camera orientation smoothly when switching rooms
  useEffect(() => {
    yawRef.current = degToRad(initialYawDeg);
    pitchRef.current = 0;
    fovRef.current = 72;
  }, [imageUrl, initialYawDeg]);

  // Fullscreen state listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // WebGL setup & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl =
        canvas.getContext('webgl', { antialias: true, powerPreference: 'high-performance' }) ||
        (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    } catch {
      gl = null;
    }

    if (!gl) {
      setWebglSupported(false);
      setLoadingTex(false);
      return;
    }

    const compileShader = (type: number, src: string) => {
      if (!gl) return null;
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setWebglSupported(false);
      setLoadingTex(false);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setWebglSupported(false);
      setLoadingTex(false);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglSupported(false);
      setLoadingTex(false);
      return;
    }
    gl.useProgram(prog);

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uForward = gl.getUniformLocation(prog, 'uForward');
    const uRight = gl.getUniformLocation(prog, 'uRight');
    const uUp = gl.getUniformLocation(prog, 'uUp');
    const uTanHalfFov = gl.getUniformLocation(prog, 'uTanHalfFov');
    const uAspect = gl.getUniformLocation(prog, 'uAspect');
    const uTex = gl.getUniformLocation(prog, 'uTex');

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // Warm placeholder 1x1 pixel until image loads
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([24, 24, 27, 255])
    );
    gl.uniform1i(uTex, 0);

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let frameCounter = 0;

    const render = (now: number) => {
      if (disposed || !gl) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (autoRotateRef.current && !draggingRef.current) {
        yawRef.current += dt * 0.14;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displayW = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const displayH = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
        gl.viewport(0, 0, displayW, displayH);
      }

      const aspect = displayW / displayH;
      const tanHalfFov = Math.tan(degToRad(fovRef.current) * 0.5);
      const { forward, right, up } = computeBasis(yawRef.current, pitchRef.current);

      gl.uniform3fv(uForward, forward);
      gl.uniform3fv(uRight, right);
      gl.uniform3fv(uUp, up);
      gl.uniform1f(uTanHalfFov, tanHalfFov);
      gl.uniform1f(uAspect, aspect);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Project hotspots & heading at ~30fps for crisp UI without excessive React re-renders
      frameCounter += 1;
      if (frameCounter % 2 === 0) {
        const normDeg = (((yawRef.current * 180) / Math.PI) % 360 + 360) % 360;
        setHeadingDeg(Math.round(normDeg));

        const nextProjected: ProjectedHotspot[] = [];
        for (const hs of hotspotsRef.current) {
          const hy = degToRad(hs.yawDeg);
          const hp = degToRad(hs.pitchDeg);
          const hDir: [number, number, number] = [
            Math.cos(hp) * Math.sin(hy),
            Math.sin(hp),
            Math.cos(hp) * Math.cos(hy),
          ];
          const zCam =
            hDir[0] * forward[0] + hDir[1] * forward[1] + hDir[2] * forward[2];
          if (zCam <= 0.15) continue;

          const xCam = hDir[0] * right[0] + hDir[1] * right[1] + hDir[2] * right[2];
          const yCam = hDir[0] * up[0] + hDir[1] * up[1] + hDir[2] * up[2];
          const ndcX = xCam / (zCam * aspect * tanHalfFov);
          const ndcY = yCam / (zCam * tanHalfFov);

          if (Math.abs(ndcX) <= 0.96 && Math.abs(ndcY) <= 0.92) {
            nextProjected.push({
              ...hs,
              screenX: (ndcX * 0.5 + 0.5) * 100,
              screenY: (0.5 - ndcY * 0.5) * 100,
            });
          }
        }
        setProjectedHotspots(nextProjected);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    // Load texture when imageUrl changes (handled via separate effect sharing tex? Let's load right here & attach tex to ref)
    (canvas as HTMLCanvasElement & { __glTex?: WebGLTexture | null; __glCtx?: WebGLRenderingContext | null }).__glTex = tex;
    (canvas as HTMLCanvasElement & { __glCtx?: WebGLRenderingContext | null }).__glCtx = gl;

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      gl?.deleteTexture(tex);
      gl?.deleteBuffer(quadBuf);
      gl?.deleteProgram(prog);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, []);

  // Load equirectangular image into WebGL texture whenever imageUrl changes
  useEffect(() => {
    if (!webglSupported) return;
    setLoadingTex(true);
    let cancelled = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current as
        | (HTMLCanvasElement & {
            __glTex?: WebGLTexture | null;
            __glCtx?: WebGLRenderingContext | null;
          })
        | null;
      const gl = canvas?.__glCtx;
      const tex = canvas?.__glTex;
      if (gl && tex) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        // Use LINEAR without mipmaps so fract(u) wrap at 360 seam has zero derivative artifact
        const isPot = (n: number) => n > 0 && (n & (n - 1)) === 0;
        const wrapS = isPot(img.width) && isPot(img.height) ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      }
      setLoadingTex(false);
    };
    img.onerror = () => {
      if (!cancelled) setLoadingTex(false);
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl, webglSupported]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Ignore clicks on buttons/hotspots
    if ((e.target as HTMLElement).closest('button')) return;
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };

    const sensitivity = 0.0032 * (fovRef.current / 72);
    yawRef.current -= dx * sensitivity;
    pitchRef.current = clamp(pitchRef.current + dy * sensitivity, -1.22, 1.22);
  };

  const stopDrag = () => {
    draggingRef.current = false;
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    fovRef.current = clamp(fovRef.current + e.deltaY * 0.04, 38, 95);
  };

  const adjustZoom = useCallback((delta: number) => {
    fovRef.current = clamp(fovRef.current + delta, 38, 95);
  }, []);

  const resetView = useCallback(() => {
    yawRef.current = degToRad(initialYawDeg);
    pitchRef.current = 0;
    fovRef.current = 72;
  }, [initialYawDeg]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen permission errors
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onWheel={handleWheel}
      className="relative h-[420px] sm:h-[540px] fullscreen:h-screen rounded-3xl fullscreen:rounded-none overflow-hidden border border-zinc-200 bg-zinc-950 select-none cursor-grab active:cursor-grabbing shadow-xl touch-none"
    >
      {webglSupported ? (
        <canvas ref={canvasRef} className="w-full h-full block" />
      ) : (
        <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
      )}

      <Panorama360Hud
        webglSupported={webglSupported}
        loadingTex={loadingTex}
        projectedHotspots={projectedHotspots}
        tag={tag}
        headingDeg={headingDeg}
        autoRotate={autoRotate}
        isFullscreen={isFullscreen}
        title={title}
        description={description}
        onSelectHotspot={onSelectHotspot}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        onAdjustZoom={adjustZoom}
        onResetView={resetView}
        onToggleFullscreen={() => void toggleFullscreen()}
      />
    </div>
  );
}
