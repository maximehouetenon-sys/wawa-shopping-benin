"use client";

import { useState, useRef, useEffect } from "react";
import { Sparkles, Check, Upload, RotateCcw } from "lucide-react";

type StudioPreset = "white" | "warm" | "vivid";

interface AdminImageStudioProps {
  onApplyImage: (file: File) => Promise<void> | void;
}

export function AdminImageStudio({ onApplyImage }: AdminImageStudioProps) {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [preset, setPreset] = useState<StudioPreset>("warm");
  const [processing, setProcessing] = useState(false);
  const [applying, setApplying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!sourceUrl || !canvasRef.current) return;
    let cancelled = false;
    setProcessing(true);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const size = 800;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Fond studio selon le preset
      ctx.fillStyle = preset === "warm" ? "#FAF9F7" : "#FFFFFF";
      ctx.fillRect(0, 0, size, size);

      // 2. Recentrage intelligent avec marge studio (8%)
      const padding = size * 0.08;
      const maxDim = size - padding * 2;
      const scale = Math.min(maxDim / img.width, maxDim / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (size - drawW) / 2;
      const dy = (size - drawH) / 2;

      // 3. Filtres d'amélioration optique (luminosité, contraste, saturation)
      ctx.save();
      if (preset === "vivid") {
        ctx.filter = "contrast(1.12) saturate(1.18) brightness(1.04)";
      } else if (preset === "white") {
        ctx.filter = "contrast(1.08) saturate(1.06) brightness(1.06)";
      } else {
        ctx.filter = "contrast(1.06) saturate(1.08) brightness(1.03)";
      }

      // Ombre portée douce sous le produit
      ctx.shadowColor = "rgba(70, 36, 70, 0.10)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;

      // Coins légèrement adoucis pour le cadrage
      const r = 20;
      ctx.beginPath();
      ctx.moveTo(dx + r, dy);
      ctx.arcTo(dx + drawW, dy, dx + drawW, dy + drawH, r);
      ctx.arcTo(dx + drawW, dy + drawH, dx, dy + drawH, r);
      ctx.arcTo(dx, dy + drawH, dx, dy, r);
      ctx.arcTo(dx, dy, dx + drawW, dy, r);
      ctx.closePath();
      ctx.clip();

      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      setProcessing(false);
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, preset]);

  const handleFileSelect = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSourceUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = async () => {
    if (!canvasRef.current) return;
    setApplying(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), "image/webp", 0.92)
      );
      if (blob) {
        const file = new File([blob], `wawa-studio-${Date.now()}.webp`, {
          type: "image/webp",
        });
        await onApplyImage(file);
        setSourceUrl(null);
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E8E4DF] bg-[#FAF9F7] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#E73E01]/10 text-[#E73E01] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#462446]">
              Studio Photo IA — Retouche Produit
            </p>
            <p className="text-[11px] text-[#5A626A]">
              Transforme une photo brute en visuel e-commerce net (800×800).
            </p>
          </div>
        </div>
        {sourceUrl && (
          <button
            type="button"
            onClick={() => setSourceUrl(null)}
            className="text-[11px] font-semibold text-[#5A626A] hover:text-[#462446] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Réinitialiser
          </button>
        )}
      </div>

      {!sourceUrl ? (
        <label className="flex items-center justify-center gap-2 text-xs font-bold cursor-pointer px-3 py-3 rounded-xl bg-white border border-dashed border-[#355C7D]/40 text-[#355C7D] hover:border-[#E73E01] hover:text-[#E73E01] transition-colors">
          <Upload className="w-4 h-4" />
          Charger une photo brute à optimiser
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileSelect(f);
            }}
          />
        </label>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "warm", label: "Fond Wawa" },
                { id: "white", label: "Studio Blanc" },
                { id: "vivid", label: "Éclat Couleurs" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreset(opt.id)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  preset === opt.id
                    ? "bg-[#462446] text-white border-[#462446]"
                    : "bg-white text-[#462446] border-[#E8E4DF] hover:border-[#355C7D]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative rounded-xl overflow-hidden border border-[#E8E4DF] bg-white aspect-square max-h-52 mx-auto">
            <canvas
              ref={canvasRef}
              className="w-full h-full object-contain"
            />
            {processing && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center text-xs font-semibold text-[#462446]">
                Traitement en cours...
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={applying || processing}
            onClick={handleConfirm}
            className="w-full py-2.5 rounded-full bg-[#47B39D] hover:bg-[#369380] disabled:opacity-50 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" />
            {applying ? "Enregistrement..." : "Valider et utiliser cette image"}
          </button>
        </div>
      )}
    </div>
  );
}
