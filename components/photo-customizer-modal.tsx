"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Check,
  Crop,
  Move,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export type AspectRatioType = "1:1" | "4:3" | "3:4" | "16:9" | "original";

export interface CropSettings {
  zoom: number;
  panX: number;
  panY: number;
  aspectRatio: AspectRatioType;
}

interface PhotoCustomizerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageSource: string | File | null;
  title?: string;
  initialCropSettings?: Partial<CropSettings>;
  onApply: (croppedBlob: Blob, croppedFile: File, settings: CropSettings) => Promise<void> | void;
}

const ASPECT_RATIO_VALUES: { id: AspectRatioType; ratio: number | null }[] = [
  { id: "1:1", ratio: 1 },
  { id: "4:3", ratio: 4 / 3 },
  { id: "3:4", ratio: 3 / 4 },
  { id: "16:9", ratio: 16 / 9 },
  { id: "original", ratio: null },
];

export function PhotoCustomizerModal({
  open,
  onOpenChange,
  imageSource,
  title,
  initialCropSettings,
  onApply,
}: PhotoCustomizerModalProps) {
  const { dict } = useTranslation();
  const pm = dict.photoModal;
  const effectiveTitle = title || pm.defaultTitle;
  const ASPECT_RATIOS: { id: AspectRatioType; label: string; ratio: number | null }[] = [
    { id: "1:1", label: pm.ratioSquare, ratio: 1 },
    { id: "4:3", label: pm.ratioStandard, ratio: 4 / 3 },
    { id: "3:4", label: pm.ratioPortrait, ratio: 3 / 4 },
    { id: "16:9", label: pm.ratioWide, ratio: 16 / 9 },
    { id: "original", label: pm.ratioSquare ? "Original" : "Original", ratio: null },
  ];
  const [zoom, setZoom] = useState<number>(initialCropSettings?.zoom ?? 1);
  const [pan, setPan] = useState<{ x: number; y: number }>({
    x: initialCropSettings?.panX ?? 0,
    y: initialCropSettings?.panY ?? 0,
  });
  const [aspectRatio, setAspectRatio] = useState<AspectRatioType>(
    initialCropSettings?.aspectRatio ?? "1:1"
  );
  const [imgUrl, setImgUrl] = useState<string>("");
  const [imgDimensions, setImgDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [applying, setApplying] = useState(false);
  const [originalFile, setOriginalFile] = useState<File | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Load image from File or URL
  useEffect(() => {
    if (!open || !imageSource) return;

    if (imageSource instanceof File) {
      setOriginalFile(imageSource);
      const url = URL.createObjectURL(imageSource);
      setImgUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else if (typeof imageSource === "string") {
      setImgUrl(imageSource);
    }
  }, [open, imageSource]);

  // Reset to default
  const handleReset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setAspectRatio(initialCropSettings?.aspectRatio ?? "1:1");
  }, [initialCropSettings]);

  // Pointer drag events for pan
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY * -0.0015;
    setZoom((prev) => Math.min(Math.max(0.5, prev + delta), 4));
  };

  // Calculate crop target aspect ratio
  const getSelectedRatioValue = (): number => {
    const found = ASPECT_RATIO_VALUES.find((a) => a.id === aspectRatio);
    if (found && found.ratio) return found.ratio;
    if (imgDimensions.width && imgDimensions.height) {
      return imgDimensions.width / imgDimensions.height;
    }
    return 1;
  };

  // Generate cropped high-res image
  const handleApply = async () => {
    if (!imageRef.current || !containerRef.current) return;
    setApplying(true);

    try {
      const img = imageRef.current;
      const container = containerRef.current;
      const targetRatio = getSelectedRatioValue();

      // Viewport dimensions of crop box
      const containerRect = container.getBoundingClientRect();
      const cropWidth = containerRect.width;
      const cropHeight = containerRect.height;

      // Scale between natural image and displayed image
      const displayedWidth = img.clientWidth;
      const displayedHeight = img.clientHeight;

      const scaleX = img.naturalWidth / displayedWidth;
      const scaleY = img.naturalHeight / displayedHeight;

      // Center offset
      const cx = (displayedWidth - cropWidth) / 2 - pan.x / zoom;
      const cy = (displayedHeight - cropHeight) / 2 - pan.y / zoom;

      // Desired output canvas resolution (up to 1200px max dimension for razor-sharp clarity)
      const maxDim = 1200;
      const outWidth = (cropWidth * scaleX) / zoom;
      const outHeight = (cropHeight * scaleY) / zoom;

      // Clamp dimensions to source natural bounds
      const naturalAspect = img.naturalWidth / img.naturalHeight;
      const canvasWidth = targetRatio >= 1 ? maxDim : Math.round(maxDim * targetRatio);
      const canvasHeight = targetRatio >= 1 ? Math.round(maxDim / targetRatio) : maxDim;

      const canvas = document.createElement("canvas");
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      const ctx = canvas.getContext("2d");

      if (!ctx) throw new Error(pm.cropErrorContext);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Calculate source bounding rectangle
      const srcW = img.naturalWidth / zoom;
      const srcH = (img.naturalWidth / zoom) / targetRatio;
      const srcX = (img.naturalWidth - srcW) / 2 - (pan.x * scaleX) / zoom;
      const srcY = (img.naturalHeight - srcH) / 2 - (pan.y * scaleY) / zoom;

      ctx.drawImage(
        img,
        Math.max(0, srcX),
        Math.max(0, srcY),
        Math.min(img.naturalWidth, srcW),
        Math.min(img.naturalHeight, srcH),
        0,
        0,
        canvasWidth,
        canvasHeight
      );

      const mimeType = originalFile?.type || "image/jpeg";
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), mimeType, 0.92)
      );

      if (!blob) throw new Error(pm.cropErrorBlob);

      const fileName = originalFile ? originalFile.name : `photo-${Date.now()}.jpg`;
      const croppedFile = new File([blob], fileName, { type: mimeType });

      const settings: CropSettings = {
        zoom,
        panX: pan.x,
        panY: pan.y,
        aspectRatio,
      };

      await onApply(blob, croppedFile, settings);
      onOpenChange(false);
    } catch (err) {
      console.error("Photo crop error:", err);
    } finally {
      setApplying(false);
    }
  };

  if (!open || !imgUrl) return null;

  const currentRatio = getSelectedRatioValue();

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="photo-customizer-dialog fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-2xl bg-surface rounded-3xl border border-line p-5 sm:p-7 shadow-2xl text-ink relative max-h-[94dvh] overflow-y-auto flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky flex items-center justify-center">
              <Crop className="w-5 h-5 text-sky" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-lg sm:text-xl text-ink">
                {effectiveTitle}
              </h3>
              <span className="text-xs text-ink-soft">
                {pm.subtitle}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-10 h-10 rounded-full bg-sky-50 hover:bg-sky-100 text-ink-soft hover:text-ink flex items-center justify-center transition border border-line cursor-pointer"
            aria-label={pm.closeAria}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Crop Viewport Canvas Area */}
        <div className="my-4 flex flex-col items-center justify-center">
          <div
            ref={containerRef}
            className="relative overflow-hidden rounded-2xl bg-slate-950/90 border-2 border-focus shadow-inner flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing"
            style={{
              width: "100%",
              maxWidth: "460px",
              aspectRatio: `${currentRatio}`,
              maxHeight: "360px",
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          >
            {/* Target Alignment Overlay Grid */}
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/20 z-10">
              <div className="border-r border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-r border-b border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-white/15" />
              <div className="border-r border-white/15" />
              <div />
            </div>

            {/* Repositionable & Zoomable Image */}
            <img
              ref={imageRef}
              src={imgUrl}
              alt={pm.previewAlt}
              className="max-w-none transition-transform duration-75 pointer-events-none select-none"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
              }}
              onLoad={(e) => {
                const img = e.currentTarget;
                setImgDimensions({
                  width: img.naturalWidth,
                  height: img.naturalHeight,
                });
              }}
            />

            {/* Hint Chip */}
            <div className="absolute bottom-2 left-2 z-20 bg-black/60 backdrop-blur-xs px-2 py-1 rounded-md text-[11px] text-white flex items-center gap-1.5 pointer-events-none">
              <Move className="w-3 h-3 text-sky" />
              <span>{pm.dragToMove}</span>
            </div>
          </div>
        </div>

        {/* Aspect Ratio Selector */}
        <div className="space-y-2 mb-3">
          <label className="text-xs font-bold text-ink uppercase tracking-wider block">
            {pm.aspectRatio}
          </label>
          <div className="flex flex-wrap gap-2">
            {ASPECT_RATIOS.map((ar) => (
              <button
                key={ar.id}
                type="button"
                onClick={() => setAspectRatio(ar.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  aspectRatio === ar.id
                    ? "bg-accent text-white border-accent shadow-xs"
                    : "bg-surface hover:bg-surface-soft text-ink-soft hover:text-ink border-line"
                }`}
              >
                {ar.label}
              </button>
            ))}
          </div>
        </div>

        {/* Zoom Controls Slider & Buttons */}
        <div className="p-3 rounded-2xl bg-surface-soft border border-line space-y-2 mb-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink">
            <span className="flex items-center gap-1.5">
              <ZoomIn className="w-3.5 h-3.5 text-sky" /> {pm.zoomFit}
            </span>
            <span className="tabular-nums font-bold">{Math.round(zoom * 100)}%</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.max(0.5, prev - 0.1))}
              className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-surface-raised flex items-center justify-center transition cursor-pointer"
              aria-label={pm.zoomOutAria}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-sky cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
              aria-label={pm.zoomSliderAria}
            />
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.min(3, prev + 0.1))}
              className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-surface-raised flex items-center justify-center transition cursor-pointer"
              aria-label={pm.zoomInAria}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink-soft hover:text-ink flex items-center gap-1 transition cursor-pointer"
              title={pm.resetAria}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{pm.reset}</span>
            </button>
          </div>
        </div>

        {/* Action Buttons: Cancel, Reset, Apply */}
        <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2.5 rounded-xl border border-line text-xs sm:text-sm font-bold text-ink-soft hover:text-ink hover:bg-surface-soft transition cursor-pointer"
          >
            {dict.common.cancel}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={applying}
              onClick={handleApply}
              className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover active:bg-accent-pressed text-white text-xs sm:text-sm font-bold shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{applying ? pm.applySave : pm.applySave}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
