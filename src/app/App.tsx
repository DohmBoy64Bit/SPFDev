import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { AnimationCycle, Model } from "../domain/model";
import type { DecodedImage } from "../domain/formats";
import { ingestFiles, firstModel, loadStatus } from "../application/ingestion";
import { advanceAnimationFrame } from "../application/animation";
import { downloadArtifact, exportModel, type ExportFormat } from "../application/export";
import {
  TEAM_COLOR_PRESETS,
  normalizeTeamColor,
  type TeamColor,
} from "../rendering/teamColor";
import type { LoadedModel } from "../application/ingestion";
import { decodeImage, packExtract } from "../formats/reference";
import {
  bindBounds,
  buildBatches,
  buildMatrices,
  skinBatches,
  Renderer,
} from "../rendering/reference";
import { ModelTree } from "../ui/models/ModelTree";

type RenderOptions = {
  wire: boolean;
  textured: boolean;
  light: boolean;
  teamColor: TeamColor | null;
  teamFallback: boolean;
};
type LogLevel = "info" | "warn" | "error";
type LogEntry = { time: string; level: LogLevel; message: string };
type TexturePreview = { name: string; image: DecodedImage };
async function collectDroppedFiles(event: DragEvent): Promise<File[]> {
  const items = event.dataTransfer?.items;
  if (!items?.length || typeof items[0].webkitGetAsEntry !== "function")
    return Array.from(event.dataTransfer?.files ?? []);
  const collected: File[] = [];
  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject),
      );
      collected.push(file);
      return;
    }
    if (!entry.isDirectory) return;
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    let batch = await new Promise<FileSystemEntry[]>((resolve) =>
      reader.readEntries(resolve),
    );
    while (batch.length) {
      for (const child of batch) await walk(child);
      batch = await new Promise<FileSystemEntry[]>((resolve) =>
        reader.readEntries(resolve),
      );
    }
  };
  for (let index = 0; index < items.length; index += 1) {
    const entry = items[index].webkitGetAsEntry();
    if (entry) await walk(entry);
  }
  return collected.length
    ? collected
    : Array.from(event.dataTransfer?.files ?? []);
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
const textureCanvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<InstanceType<typeof Renderer> | null>(null);
  const modelRef = useRef<Model | null>(null);
  const batchesRef = useRef<ReturnType<typeof buildBatches>>([]);
  const texturesRef = useRef<Map<string, { name: string; bytes: Uint8Array }>>(
    new Map(),
  );
  const packsRef = useRef<Awaited<ReturnType<typeof ingestFiles>>["packs"]>([]);
  const cameraRef = useRef({
    yaw: 0.7,
    pitch: 0.35,
    dist: 5,
    panX: 0,
    panY: 0,
    radius: 1,
    center: [0, 0, 0],
  });
  const [model, setModel] = useState<Model | null>(null);
  const [loadedModels, setLoadedModels] = useState<LoadedModel[]>([]);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [displayedAssetCount, setDisplayedAssetCount] = useState(0);
  const [consoleLog, setConsoleLog] = useState<LogEntry[]>([]);
  const logEvent = (message: string, level: LogLevel = "info") => {
    const time = new Date().toLocaleTimeString([], { hour12: false });
    setConsoleLog((entries) => [
      ...entries.slice(-99),
      { time, level, message },
    ]);
  };
  const reportStatus = (message: string, level: LogLevel = "info") => {
    setStatus(message);
    logEvent(message, level);
  };
  const [openModal, setOpenModal] = useState<"help" | "console" | null>(null);
// Temporarily disabled until WebGL frame capture is fixed.
// const [exportPreview, setExportPreview] = useState<string | null>(null);
const [exportFormat, setExportFormat] = useState<ExportFormat>("glb");
const [exportTeamColor, setExportTeamColor] = useState(false);
const [exportTeamFallback, setExportTeamFallback] = useState(false);
const [texturePreview, setTexturePreview] = useState<TexturePreview | null>(null);
const [textureZoom, setTextureZoom] = useState(1);
const [texturePan, setTexturePan] = useState({ x: 0, y: 0 });
const textureDragRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
useEffect(() => {
if (!texturePreview || !textureCanvasRef.current) return;
const canvas = textureCanvasRef.current;
canvas.width = texturePreview.image.width;
canvas.height = texturePreview.image.height;
const context = canvas.getContext("2d");
if (!context) return;
const imageData = context.createImageData(
texturePreview.image.width,
texturePreview.image.height,
);
imageData.data.set(texturePreview.image.rgba);
context.putImageData(imageData, 0, 0);
}, [texturePreview]);
  const [selectedPath, setSelectedPath] = useState("");
  const [status, setStatus] = useState("");
  const [textureHint, setTextureHint] = useState("textures: none");
  const [teamPreset, setTeamPreset] = useState("Off");
const [teamColorOpen, setTeamColorOpen] = useState(false);
const [exportOpen, setExportOpen] = useState(false);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [frame, setFrame] = useState(0);
  const [reducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true,
  );
  const [playing, setPlaying] = useState(() => !reducedMotion);
  const [speed, setSpeed] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("sarges.god.forge.settings") ?? "{}",
      ) as { speed?: number };
      return typeof saved.speed === "number" ? saved.speed : 1;
    } catch {
      return 1;
    }
  });
  const [options, setOptions] = useState<RenderOptions>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("sarges.god.forge.settings") ?? "{}",
      ) as Partial<RenderOptions>;
      return {
        wire: Boolean(saved.wire),
        textured: saved.textured !== false,
        light: saved.light !== false,
        teamColor: null,
        teamFallback: false,
      };
    } catch {
      return {
        wire: false,
        textured: true,
        light: true,
        teamColor: null,
        teamFallback: false,
      };
    }
  });
  const frameRef = useRef(frame);
  const cycleIndexRef = useRef(cycleIndex);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const optionsRef = useRef(options);
  useEffect(() => {
    frameRef.current = frame;
    cycleIndexRef.current = cycleIndex;
    playingRef.current = playing;
    speedRef.current = speed;
    optionsRef.current = options;
  }, [cycleIndex, frame, options, playing, speed]);
  const toggle = (key: "wire" | "textured" | "light") =>
    setOptions((current) => ({ ...current, [key]: !current[key] }));
const handleExport = (format: ExportFormat, includeTeamColor = Boolean(options.teamColor), tintAllSurfaces = options.teamFallback) => {
    if (!modelRef.current) return;
    try {
      const artifact = exportModel(modelRef.current, texturesRef.current, format, {
applyTeamColor: includeTeamColor,
teamColor: includeTeamColor ? options.teamColor : null,
tintAllSurfaces: includeTeamColor && tintAllSurfaces,
      });
      downloadArtifact(artifact);
      reportStatus(`exported ${artifact.filename}`);
      for (const warning of artifact.warnings) logEvent(warning, "warn");
      setExportOpen(false);
    } catch (error) {
      reportStatus(`export failed: ${error instanceof Error ? error.message : "unknown error"}`, "error");
    }
  };
  const applyTeamColor = (value: string) => {
    setTeamPreset(value);
    setOptions((current) => ({
      ...current,
      teamColor:
        value === "Off"
          ? null
          : TEAM_COLOR_PRESETS[value as keyof typeof TEAM_COLOR_PRESETS] ??
            normalizeTeamColor(value),
teamFallback: value === "Off" ? false : current.teamFallback,
    }));
  };
  const resetCamera = () => {
    const camera = cameraRef.current;
    camera.yaw = 0.7;
    camera.pitch = 0.35;
    camera.dist = camera.radius * 3;
    camera.panX = 0;
    camera.panY = 0;
  };
  const activateModel = (selected: LoadedModel) => {
    const parsed = selected.model;
    const batches = buildBatches(parsed);
    const bounds = bindBounds(parsed, batches);
    modelRef.current = parsed;
    batchesRef.current = batches;
    const radius =
      bounds?.sphereRadius ?? (parsed.radius > 0 ? parsed.radius : 1);
    const center = bounds?.center ?? parsed.center;
    cameraRef.current = {
      ...cameraRef.current,
      radius,
      dist: radius * 3,
      center: [...center] as [number, number, number],
    };
    setModel(parsed);
    setSelectedPath(selected.path);
    setCycleIndex(0);
    setFrame(0);
setPlaying(!reducedMotion && parsed.anims.length > 0);
    const uploadedTextures = new Set<string>();
    for (const bucket of parsed.buckys) {
      if (!bucket.tex0 || !rendererRef.current) continue;
      const key =
        bucket.tex0
          .replace(/\\/g, "/")
          .split("/")
          .pop()
          ?.replace(/\.[^.]+$/, "")
          .toLowerCase() ?? "";
      let bytes = texturesRef.current.get(key)?.bytes;
      if (!bytes)
        for (const pack of packsRef.current) {
          bytes =
            packExtract(pack, `${key}.tga`) ??
            packExtract(pack, `${key}.bmp`) ??
            undefined;
          if (bytes) break;
        }
      const image = bytes ? decodeImage(bucket.tex0, bytes) : null;
      if (image) {
        rendererRef.current.setTexture(key, image);
        uploadedTextures.add(key);
      }
    }
    setTextureHint(
      uploadedTextures.size
        ? `textures: ${[...uploadedTextures].join(", ")}`
        : "textures: none",
    );
    reportStatus(`loaded ${selected.path}`);
  };
  const applyAssets = (assets: Awaited<ReturnType<typeof ingestFiles>>) => {
    const selected = firstModel(assets);
    setAssetsLoaded(
      assets.models.length > 0 ||
        assets.textures.size > 0 ||
        assets.packs.length > 0,
    );
    setLoadedModels(assets.models);
    texturesRef.current = assets.textures;
    packsRef.current = assets.packs;
    const skippedDetail = assets.skipped
      ? `; skipped ${assets.skipped} invalid file${assets.skipped === 1 ? "" : "s"}: ${assets.skippedFiles.join(", ")}`
      : "";
    if (!selected) {
      reportStatus(
        `${loadStatus(assets)}${skippedDetail}`,
        assets.skipped ? "warn" : "info",
      );
      return;
    }
    activateModel(selected);
    if (assets.skipped)
      reportStatus(
        `loaded ${assets.models.length} models${skippedDetail}`,
        "warn",
      );
    else
      logEvent(
        `ingested ${assets.models.length} model${assets.models.length === 1 ? "" : "s"}`,
      );
  };
  useEffect(() => {
    const target = loadedModels.length;
    if (!target) return;
    let frame = 0;
    const started = Date.now();
    const animateCount = () => {
      const progress = Math.min(1, (Date.now() - started) / 700);
      setDisplayedAssetCount(Math.floor(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = window.setTimeout(animateCount, 16);
    };
    frame = window.setTimeout(animateCount, 0);
    return () => window.clearTimeout(frame);
  }, [loadedModels.length]);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
if (event.key === "Escape") {
setOpenModal(null);
setExportOpen(false);
}
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    try {
      rendererRef.current = new Renderer(canvasRef.current);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "WebGL2 is unavailable";
      console.warn(message);
      window.setTimeout(() => logEvent(message, "error"), 0);
      return;
    }
    const resize = () => rendererRef.current?.resize();
    window.addEventListener("resize", resize);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(
      canvasRef.current.parentElement ?? canvasRef.current,
    );
    resize();
    return () => {
      window.removeEventListener("resize", resize);
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const over = (event: DragEvent) => {
      event.preventDefault();
      document.body.classList.add("dragging");
    };
    const leave = (event: DragEvent) => {
      event.preventDefault();
      if (event.target === document.body)
        document.body.classList.remove("dragging");
    };
    const drop = async (event: DragEvent) => {
      event.preventDefault();
      document.body.classList.remove("dragging");
      const files = await collectDroppedFiles(event);
      if (files.length)
        await ingestFiles(files)
          .then(applyAssets)
          .catch((error: unknown) =>
            reportStatus(
              `error: ${error instanceof Error ? error.message : "could not read dropped files"}`,
              "error",
            ),
          );
    };
    document.addEventListener("dragover", over);
    document.addEventListener("dragleave", leave);
    document.addEventListener("drop", drop);
    return () => {
      document.removeEventListener("dragover", over);
      document.removeEventListener("dragleave", leave);
      document.removeEventListener("drop", drop);
    };
    // The drop listener intentionally binds once; it reads the stable application actions above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let last = performance.now();
    let lastTimelineUpdate = last;
    let handle = 0;
    const loop = (now: number) => {
      const current = modelRef.current;
      const renderer = rendererRef.current;
      if (current && renderer) {
        const cycle = current.anims[cycleIndexRef.current] as
          | AnimationCycle
          | undefined;
        const currentFrame = frameRef.current;
        const boundedFrame =
          playingRef.current && cycle
            ? advanceAnimationFrame(
                currentFrame,
                now - last,
                cycle.maxFrame,
                speedRef.current,
              )
            : cycle && cycle.maxFrame > 0
              ? Math.max(0, Math.min(currentFrame, cycle.maxFrame))
              : 0;
        frameRef.current = boundedFrame;
        if (now - lastTimelineUpdate >= 50) {
          setFrame(boundedFrame);
          lastTimelineUpdate = now;
        }
        const matrices = buildMatrices(
          current,
          cycle ?? null,
          boundedFrame,
          Boolean(cycle),
        );
        const skinned = skinBatches(
          current,
          batchesRef.current,
          matrices,
        ) as Array<{
          tex: number;
          texKey?: string;
          diffuse: number[];
          pos: Float32Array;
          nrm: Float32Array;
          uv: Float32Array;
        }>;
        for (const batch of skinned) {
          const name =
            batch.tex >= 0 && current.buckys[batch.tex]
              ? current.buckys[batch.tex].tex0
              : "";
          batch.texKey = name
            ? name
                .replace(/\\/g, "/")
                .split("/")
                .pop()
                ?.replace(/\.[^.]+$/, "")
                .toLowerCase()
            : "";
        }
        renderer.draw(skinned, cameraRef.current, optionsRef.current);
      }
      last = now;
      handle = requestAnimationFrame(loop);
    };
    handle = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(handle);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "sarges.god.forge.settings",
        JSON.stringify({ ...options, speed }),
      );
    } catch {
      /* local settings are optional */
    }
  }, [options, speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dragging = false;
    let button = 0;
    let lastX = 0;
    let lastY = 0;
    const down = (event: PointerEvent) => {
      dragging = true;
      button = event.button;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      const camera = cameraRef.current;
      if (button === 2) {
        camera.panX -= dx * 0.002 * camera.dist;
        camera.panY += dy * 0.002 * camera.dist;
      } else {
        camera.yaw += dx * 0.01;
        camera.pitch = Math.max(-1.5, Math.min(1.5, camera.pitch + dy * 0.01));
      }
    };
    const stop = () => {
      dragging = false;
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const camera = cameraRef.current;
      camera.dist *= event.deltaY > 0 ? 1.1 : 0.9;
      camera.dist = Math.max(camera.dist, camera.radius * 0.05);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", stop);
      canvas.removeEventListener("pointercancel", stop);
      canvas.removeEventListener("wheel", wheel);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement | null)?.tagName === "INPUT") return;
      switch (event.key.toLowerCase()) {
        case "w":
          toggle("wire");
          break;
        case "t":
          toggle("textured");
          break;
        case "k":
          toggle("light");
          break;
        case " ":
if (!modelRef.current?.anims.length) break;
          setPlaying((value) => !value);
          event.preventDefault();
          break;
        case "n":
          if (modelRef.current?.anims.length) {
            setCycleIndex(
              (value) => (value + 1) % modelRef.current!.anims.length,
            );
            setFrame(0);
          }
          break;
        case "p":
          if (modelRef.current?.anims.length) {
            setCycleIndex(
              (value) =>
                (value + modelRef.current!.anims.length - 1) %
                modelRef.current!.anims.length,
            );
            setFrame(0);
          }
          break;
        case "0":
          resetCamera();
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const loadFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    try {
      const assets = await ingestFiles(files);
      applyAssets(assets);
    } catch (error) {
      reportStatus(
        `error: ${error instanceof Error ? error.message : "could not read model"}`,
        "error",
      );
    }
  };

const openTexturePreview = (textureKey: string) => {
const uploaded = texturesRef.current.get(textureKey);
let name = uploaded?.name ?? `${textureKey}.tga`;
let bytes = uploaded?.bytes;
if (!bytes) {
for (const pack of packsRef.current) {
bytes =
packExtract(pack, `${textureKey}.tga`) ??
packExtract(pack, `${textureKey}.bmp`) ??
undefined;
if (bytes) {
name = pack.entries.find((entry) =>
entry.name.toLowerCase() === `${textureKey}.tga` ||
entry.name.toLowerCase() === `${textureKey}.bmp`,
)?.name ?? name;
break;
}
}
}
if (!bytes) return;
const image = decodeImage(name, bytes);
if (image) {
setTexturePreview({ name, image });
setTextureZoom(1);
setTexturePan({ x: 0, y: 0 });
}
};
const openExportModal = () => {
if (!model) return;
setExportFormat("glb");
setExportTeamColor(Boolean(options.teamColor));
setExportTeamFallback(options.teamFallback);
// Temporarily disabled until WebGL frame capture is fixed.
// setExportPreview(canvasRef.current?.toDataURL("image/png") ?? null);
setExportOpen(true);
};
const cycle = model?.anims[cycleIndex];
const hasAnimations = Boolean(model?.anims.length);
  return (
    <main
      className={`app-shell${assetsLoaded ? " app-shell--assets-loaded" : ""}`}
      aria-labelledby="app-title"
    >
      <header className="app-header">
        <div className="header-brand">
          <span className="header-kicker">SPF / OPERATIONS TABLE</span>
          <h1 id="app-title">Sarge&apos;s Plastic Forge</h1>
        </div>
        <p className="header-model-count">
          {loadedModels.length ? (
            <span className="header-linked">
              <span>LINK ESTABLISHED</span>
              <span className="header-asset-count">
                {displayedAssetCount} ASSETS LOADED
              </span>
            </span>
          ) : (
            <span className="header-waiting">
              AWAITING SIGNAL LINK{" "}
              <span className="header-waiting-pulse" aria-hidden="true">
                •••
              </span>
            </span>
          )}
        </p>
      </header>
      <aside
        className="app-panel app-panel--left"
        aria-label="View and playback controls"
      >
        <div className="panel-title">
          <span className="panel-index">01</span>
          <h2>Orders</h2>
        </div>
        <div className="file-actions file-actions--orders">
          <label
            className="file-button file-button--icon"
            htmlFor="folder-input"
            title="Load folder"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" />
              <path d="M3 10h18" />
            </svg>
            <span className="sr-only">Load folder...</span>
          </label>
          <label
            className="file-button file-button--icon"
            htmlFor="file-input"
            title="Load file"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 2H6a2.5 2.5 0 0 0-2 2.5v15A2.5 2.5 0 0 0 4.5 21h13a2.5 2.5 0 0 0 2.5-2.5V8z" />
              <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
            </svg>
            <span className="sr-only">File...</span>
          </label>
          <input
            id="file-input"
            type="file"
            accept=".god,.tga,.bmp,.x,.x-e"
            multiple
            onChange={loadFiles}
          />
          <input
            id="folder-input"
            type="file"
            accept=".god,.tga,.bmp,.x,.x-e"
            multiple
            onChange={loadFiles}
            ref={(element) => element?.setAttribute("webkitdirectory", "")}
          />
        </div>
        <div className="utility-actions">
          <button
            className="button--icon"
            type="button"
            title="Help"
            aria-label="Help"
            onClick={() => setOpenModal("help")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.7 9a2.4 2.4 0 1 1 4.2 1.6c-.9.8-1.9 1.2-1.9 2.7M12 17h.01" />
            </svg>
          </button>
          <button
            className="button--icon"
            type="button"
            title="Console"
            aria-label="Console"
            onClick={() => setOpenModal("console")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m4 17 5-5-5-5M12 19h8" />
            </svg>
          </button>
        </div>
<div className="export-control">
<button className="button--icon export-control__button" type="button" title="Export model" aria-label="Export model" aria-expanded={exportOpen} disabled={!model} onClick={openExportModal}>
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
</button>
</div>
        <h2>View controls</h2>
        <div className="control-row">
          <button
            className="toggle toggle--icon"
            type="button"
            aria-pressed={options.wire}
            title="Wireframe"
            onClick={() => toggle("wire")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 4h16v16H4z" />
              <path d="M4 12h16M12 4v16" />
            </svg>
            <span className="sr-only">Wireframe</span>
          </button>
        </div>
        <div className="control-row">
          <button
            className="toggle toggle--icon"
            type="button"
            aria-pressed={options.textured}
            title="Textures"
            onClick={() => toggle("textured")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
            <span className="sr-only">Textures</span>
          </button>
        </div>
        <div className="control-row">
          <button
            className="toggle toggle--icon"
            type="button"
            aria-pressed={options.light}
            title="Lighting"
            onClick={() => toggle("light")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
            <span className="sr-only">Lighting</span>
          </button>
        </div>
<div className="control-row">
<button
className="toggle toggle--icon"
type="button"
aria-expanded={teamColorOpen}
aria-pressed={teamColorOpen}
aria-controls="team-color-panel"
title="Team Color"
aria-label="Team Color"
onClick={() => setTeamColorOpen((open) => !open)}
>
<svg viewBox="0 0 24 24" aria-hidden="true">
<path d="M12 22a10 10 0 1 1 10-10c0 1.1-.9 2-2 2h-1.5a1.5 1.5 0 0 0 0 3H20a2 2 0 0 1 2 2 3 3 0 0 1-3 3Z" />
<circle cx="7.5" cy="10.5" r="1" />
<circle cx="10.5" cy="6.5" r="1" />
<circle cx="15.5" cy="6.5" r="1" />
</svg>
<span className="sr-only">Team Color</span>
</button>
</div>
{teamColorOpen && (
<div id="team-color-panel" className="team-color-control">
        <label htmlFor="team-color-select">Team color</label>
        <select
          id="team-color-select"
          value={teamPreset}
          onChange={(event) => applyTeamColor(event.target.value)}
        >
          <option>Off</option>
          {Object.keys(TEAM_COLOR_PRESETS).map((name) => (
            <option key={name}>{name}</option>
          ))}
          <option value="#808080">Custom gray</option>
        </select>
<label className="team-color-custom-label" htmlFor="custom-team-color">Custom Color</label>
<input
id="custom-team-color"
          aria-label="Custom team color"
          type="color"
          value={teamPreset.startsWith("#") ? teamPreset : "#0d8800"}
          onChange={(event) => applyTeamColor(event.target.value)}
        />
        <label className="team-color-fallback">
          <input
            type="checkbox"
            checked={options.teamFallback}
            onChange={(event) =>
              setOptions((current) => ({
                ...current,
                teamFallback: event.target.checked,
              }))
            }
          />
          Tint all surfaces if no mask is present
        </label>
</div>
)}
        <h2>Playback controls</h2>
        <div className="control-row">
          <button
            className="toggle toggle--icon"
            type="button"
            aria-pressed={playing}
disabled={!hasAnimations}
            title={playing ? "Pause" : "Play"}
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m7 4 13 8-13 8z" />
              </svg>
            )}
            <span className="sr-only">Play / Pause</span>
          </button>
        </div>
        <div className="control-row control-row--split">
          <button
            className="button--icon"
            type="button"
disabled={!hasAnimations}
            title={`Playback speed ${speed}x`}
            onClick={() =>
              setSpeed(
                (value) =>
                  ({ 0.25: 0.5, 0.5: 1, 1: 2, 2: 4, 4: 0.25 })[value] ?? 1,
              )
            }
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3a9 9 0 1 0 9 9" />
              <path d="M12 7v5l3 2" />
              <path d="M17 4h4v4" />
            </svg>
            <span className="sr-only">{speed}x</span>
          </button>
          <button
            className="button--icon"
            type="button"
            title="Reset view"
            onClick={resetCamera}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v6h6" />
            </svg>
            <span className="sr-only">Reset view</span>
          </button>
        </div>
        <h2>
          Animation{" "}
          {model?.anims.length
            ? `${cycleIndex + 1} / ${model.anims.length}`
            : ""}
        </h2>
        <div className="cycles">
          {model?.anims.map((item, index) => (
            <button
              className="cycle-btn"
              key={`${item.name}-${index}`}
              type="button"
              aria-pressed={index === cycleIndex}
              onClick={() => {
                setCycleIndex(index);
                setFrame(0);
                setPlaying(true);
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
      </aside>
      <section
        className="app-panel app-viewport"
        aria-label="3D model viewport"
      >
        <canvas
          ref={canvasRef}
          id="canvas"
          aria-label="Interactive 3D model canvas"
        />
        {!model && (
          <div
            className="viewport-boot-screen"
            aria-label="Field tablet loading"
          >
            <div className="boot-grid" aria-hidden="true" />
            <div className="boot-sweep" aria-hidden="true" />
            <div className="boot-reticle" aria-hidden="true">
              <span />
              <i />
              <b />
              <em />
            </div>
            <div className="boot-orbit" aria-hidden="true">
              {Array.from({ length: 8 }, (_, index) => (
                <i
                  className={`boot-blip boot-blip--${index % 3 === 0 ? "signal" : "green"}`}
                  key={index}
                />
              ))}
            </div>
            <div className="boot-status boot-status--top">
              <span>FIELD TABLET / MK-IV</span>
              <span>LINK 00:00:00</span>
            </div>
            <div className="boot-center">
              <strong>AWAITING ASSET</strong>
              <small>LOAD A .GOD MODEL OR .X PACK TO BEGIN</small>
            </div>
            <div className="boot-status boot-status--bottom">
              <span>SYS READY</span>
              <span>OPTICAL CHANNEL OPEN</span>
              <span>WEBGL2 / STANDBY</span>
            </div>
          </div>
        )}
      </section>
      {assetsLoaded && (
        <aside
          className="app-panel app-panel--right app-panel--right--visible"
          aria-label="Asset intelligence"
        >
          <div className="panel-title">
            <span className="panel-index">02</span>
            <h2>Asset intelligence</h2>
          </div>
          <section
            className="asset-section asset-section--readout"
            aria-labelledby="mesh-title"
          >
            <h3 id="mesh-title">Mesh data</h3>
            {model ? (
              <dl className="mesh-readout">
                <div>
                  <dt>MeshRoot</dt>
                  <dd>{model.version}.0</dd>
                </div>
                <div>
                  <dt>Verts</dt>
                  <dd>{model.numVerts}</dd>
                </div>
                <div>
                  <dt>Faces</dt>
                  <dd>{model.numFaces}</dd>
                </div>
                <div>
                  <dt>Buckets</dt>
                  <dd>{model.buckys.length}</dd>
                </div>
                <div>
                  <dt>Animations</dt>
                  <dd>{model.anims.length}</dd>
                </div>
              </dl>
            ) : (
              <p className="asset-list-empty">no mesh loaded</p>
            )}
          </section>
          <section className="asset-section" aria-labelledby="textures-title">
            <h3 id="textures-title">Textures</h3>
            <div
              className="asset-list"
              role="listbox"
              aria-label="Loaded textures"
            >
              {textureHint
                .replace("textures: ", "")
                .split(", ")
                .filter(Boolean)
                .map((texture) => (
<button className="asset-list-row asset-list-row--button" role="option" type="button" aria-selected="false" key={texture} onClick={() => openTexturePreview(texture)}>
                    {texture}
</button>
                ))}
              {!model && <div className="asset-list-empty">none loaded</div>}
            </div>
          </section>
          <section
            className="asset-section asset-section--files"
            aria-labelledby="assets-title"
          >
            <h3 id="assets-title">Assets</h3>
          </section>
          <ModelTree
            models={loadedModels}
            selectedPath={selectedPath}
            onSelect={activateModel}
          />
        </aside>
      )}
      {openModal && (
        <div
          className="modal-backdrop modal-backdrop--refactored"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpenModal(null);
          }}
        >
          <section
        className={`field-modal field-modal--refactored${
          openModal === "console" ? " field-modal--console" : ""
        }`}
            role="dialog"
            aria-modal="true"
            aria-label={
              openModal === "help" ? "Field manual" : "System console"
            }
          >
            <div className="field-modal__header">
              <div>
                <span className="field-modal__kicker">SPF / FIELD TABLET</span>
                <h2>
                  {openModal === "help" ? "Field manual" : "System console"}
                </h2>
              </div>
              <button
                className="button--icon field-modal__close"
                type="button"
                aria-label="Close dialog"
                onClick={() => setOpenModal(null)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            {openModal === "help" ? (
              <div className="field-modal__content">
                <h3>Keyboard controls</h3>
                <dl className="help-grid">
                  <div>
                    <dt>W</dt>
                    <dd>Toggle wireframe</dd>
                  </div>
                  <div>
                    <dt>T</dt>
                    <dd>Toggle textures</dd>
                  </div>
                  <div>
                    <dt>K</dt>
                    <dd>Toggle lighting</dd>
                  </div>
                  <div>
                    <dt>SPACE</dt>
                    <dd>Play / pause animation</dd>
                  </div>
                  <div>
                    <dt>N / P</dt>
                    <dd>Next / previous animation</dd>
                  </div>
                  <div>
                    <dt>0</dt>
                    <dd>Reset camera</dd>
                  </div>
                </dl>
                <h3>Supported assets</h3>
                <ul className="help-list">
                  <li>
                    <strong>.god</strong> model files
                  </li>
                  <li>
                    <strong>.tga</strong> textures
                  </li>
                  <li>
                    <strong>.bmp</strong> textures
                  </li>
                  <li>
                    <strong>.x</strong> packs
                  </li>
                  <li>
                    <strong>.x-e</strong> extended packs
                  </li>
                </ul>
                <h3>Loading assets</h3>
                <ul className="help-list">
                  <li>
                    <strong>Load file</strong> selects individual assets or
                    multiple files.
                  </li>
                  <li>
                    <strong>Load folder</strong> scans folders and subfolders.
                  </li>
                  <li>
                    <strong>Drag and drop</strong> accepts files or folders from
                    Explorer.
                  </li>
                  <li>
                    <strong>Bulk pack loading</strong> through file or folder
                    selection accepts <strong>.x</strong> and <strong>.x-e</strong>{' '}
                    files.
                  </li>
                  <li>
                    <strong>Point to the game install</strong> to discover its
                    packs and show available models automatically, or select one
                    specific pack.
                  </li>
                  <li>
                    <strong>Texture preview</strong> opens by selecting a texture
                    from the Textures list; use the wheel to zoom and drag to pan.
                  </li>
                  <li>
                    Packs provide texture lookup and valid embedded .god models
                    without requiring manual extraction.
                  </li>
                  <li>Invalid files and exact paths appear in Console.</li>
                </ul>
<h3>Exporting assets</h3>
<ul className="help-list">
<li>Open the <strong>Export</strong> control after loading a model.</li>
<li>Choose <strong>GLB</strong> for a Blender-ready file with original textures, or <strong>OBJ</strong> for a mesh, MTL, and texture bundle.</li>
<li>Enable <strong>Include selected team color</strong> to export the active team-color choice.</li>
<li>Enable <strong>Tint all surfaces</strong> when the model does not expose a team-color mask.</li>
</ul>
              </div>
            ) : (
              <div className="field-modal__content">
                <div className="console-readout">
                  <p>
                    <span>00:00:00</span>
                    <strong> SYSTEM READY</strong>
                  </p>
                  <p>
                    <span>STATUS</span>
                    <strong> {status || "AWAITING INPUT"}</strong>
                  </p>
                  <p>
                    <span>MODELS</span>
                    <strong> {loadedModels.length}</strong>
                  </p>
                  <p>
                    <span>WEBGL2</span>
                    <strong> {model ? "CONNECTED" : "STANDBY"}</strong>
                  </p>
                </div>
                <div className="console-log" aria-label="Live diagnostic log">
                  {consoleLog.map((entry, index) => (
                    <p
                      className={`console-log__entry console-log__entry--${entry.level}`}
                      key={`${entry.time}-${index}`}
                    >
                      <span>{entry.time}</span>
                      <strong>{entry.level.toUpperCase()}</strong>
                      <em>{entry.message}</em>
                    </p>
                  ))}
                </div>
                <p className="console-note">
                  Diagnostics are session-local and clear when the page reloads.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
      {exportOpen && model && (
        <div className="modal-backdrop modal-backdrop--refactored" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setExportOpen(false);
        }}>
          <section className="field-modal field-modal--refactored export-modal" role="dialog" aria-modal="true" aria-label="Export model">
            <div className="field-modal__header">
              <div>
                <span className="field-modal__kicker">SPF / FABRICATION BAY</span>
                <h2>Export model</h2>
              </div>
              <button className="button--icon field-modal__close" type="button" aria-label="Close export dialog" onClick={() => setExportOpen(false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className="field-modal__content export-modal__content">
              {/* Model image preview temporarily disabled until WebGL frame capture is fixed. */}
              <div className="export-modal__identity">
                <span className="field-modal__kicker">SELECTED ASSET</span>
                <strong>{selectedPath.split(/[\\/]/).pop() || "Loaded model"}</strong>
                <span>{model.buckys.length} materials · {model.anims.length} animations</span>
              </div>
              <fieldset className="export-modal__fieldset">
                <legend>Export format</legend>
                <label className={exportFormat === "glb" ? "export-choice export-choice--selected" : "export-choice"}>
                  <input type="radio" name="export-format" value="glb" checked={exportFormat === "glb"} onChange={() => setExportFormat("glb")} />
                  <span><strong>GLB</strong><small>Blender-ready package with original textures</small></span>
                </label>
                <label className={exportFormat === "obj" ? "export-choice export-choice--selected" : "export-choice"}>
                  <input type="radio" name="export-format" value="obj" checked={exportFormat === "obj"} onChange={() => setExportFormat("obj")} />
                  <span><strong>OBJ</strong><small>Mesh, MTL, and texture bundle</small></span>
                </label>
              </fieldset>
              <fieldset className="export-modal__fieldset">
                <legend>Team color</legend>
                <label className="export-toggle">
                  <input type="checkbox" checked={exportTeamColor} disabled={!options.teamColor} onChange={(event) => setExportTeamColor(event.target.checked)} />
                  <span><strong>Include selected team color</strong><small>{options.teamColor ? `${teamPreset} selected` : "Choose a team color first"}</small></span>
                </label>
                {exportTeamColor && options.teamColor && (
                  <label className="export-toggle export-toggle--nested">
                    <input type="checkbox" checked={exportTeamFallback} onChange={(event) => setExportTeamFallback(event.target.checked)} />
                    <span><strong>Tint all surfaces</strong><small>Use when the model has no team-color mask</small></span>
                  </label>
                )}
              </fieldset>
              <div className="export-modal__actions">
                <button type="button" className="export-modal__cancel" onClick={() => setExportOpen(false)}>Cancel</button>
                <button type="button" className="export-modal__download" onClick={() => handleExport(exportFormat, exportTeamColor, exportTeamFallback)}>Download {exportFormat.toUpperCase()}</button>
              </div>
            </div>
          </section>
        </div>
      )}
      {texturePreview && (
        <div
          className="modal-backdrop modal-backdrop--refactored"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setTexturePreview(null);
          }}
        >
          <section
            className="field-modal field-modal--refactored texture-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Texture preview ${texturePreview.name}`}
          >
            <div className="field-modal__header">
              <div>
                <span className="field-modal__kicker">SPF / ASSET ANALYSIS</span>
                <h2>Texture preview</h2>
              </div>
              <button
                className="button--icon field-modal__close"
                type="button"
                aria-label="Close texture preview"
                onClick={() => setTexturePreview(null)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="texture-modal__content">
              <div
                className="texture-preview-frame"
                onWheel={(event) => {
                  event.preventDefault();
                  setTextureZoom((value) =>
                    Math.min(12, Math.max(0.25, value * (event.deltaY < 0 ? 1.12 : 0.89))),
                  );
                }}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  textureDragRef.current = {
                    x: event.clientX,
                    y: event.clientY,
                    panX: texturePan.x,
                    panY: texturePan.y,
                  };
                }}
                onPointerMove={(event) => {
                  const drag = textureDragRef.current;
                  if (!drag) return;
                  setTexturePan({
                    x: drag.panX + event.clientX - drag.x,
                    y: drag.panY + event.clientY - drag.y,
                  });
                }}
                onPointerUp={(event) => {
                  textureDragRef.current = null;
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }}
                onPointerCancel={() => {
                  textureDragRef.current = null;
                }}
              >
                <canvas
                  ref={textureCanvasRef}
                  aria-label={texturePreview.name}
                  style={{
                    transform: `translate(${texturePan.x}px, ${texturePan.y}px) scale(${textureZoom})`,
                  }}
                />
              </div>
              <div className="texture-modal__meta">
                <strong>{texturePreview.name}</strong>
                <span>
                  {texturePreview.image.width} × {texturePreview.image.height} px
                </span>
              </div>
            </div>
          </section>
        </div>
      )}
      <footer className="app-footer">
        <div className="footer-row">
          <span>
            {cycle
              ? `${cycle.name}   frame ${frame.toFixed(2)} / ${cycle.maxFrame.toFixed(2)}`
              : "no animation"}
          </span>
        </div>
        <input
          aria-label="Animation timeline"
          type="range"
disabled={!hasAnimations}
          min="0"
          max={cycle?.maxFrame ?? 0}
          step="0.01"
          value={frame}
          onChange={(event) => {
            setPlaying(false);
            setFrame(Number(event.target.value));
          }}
        />
      </footer>
    </main>
  );
}
