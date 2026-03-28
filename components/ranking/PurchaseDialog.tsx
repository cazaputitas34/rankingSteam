"use client";

import { useState, useMemo } from "react";
import { ExternalLink, Pencil, Trash2, Calendar, DollarSign } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Participant } from "./types";
import { PriceEditor } from "./PriceEditor";

interface PurchaseDialogProps {
  participant: Participant | null;
  isAdmin: boolean;
  onClose: () => void;
  onRemovePurchase: (purchaseId: number) => void;
  onUpdatePrice: (purchaseId: number, newPrice: number) => void;
  onLocalUpdate: (updated: Participant | null) => void;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString("es-UY", { day: "2-digit", month: "short", year: "numeric" });
}

const CURRENT_YEAR = new Date().getFullYear();

export function PurchaseDialog({
  participant,
  isAdmin,
  onClose,
  onRemovePurchase,
  onUpdatePrice,
  onLocalUpdate,
}: PurchaseDialogProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [yearFilter, setYearFilter] = useState<number>(CURRENT_YEAR);

  // Collect available years from purchases
  const availableYears = useMemo(() => {
    if (!participant) return [CURRENT_YEAR];
    const years = new Set<number>();
    for (const p of participant.purchases) {
      if (p.created_at) {
        const y = new Date(p.created_at).getFullYear();
        if (!isNaN(y)) years.add(y);
      }
    }
    if (years.size === 0) return [CURRENT_YEAR];
    return Array.from(years).sort((a, b) => b - a);
  }, [participant]);

  // Filter purchases by selected year
  const filteredPurchases = useMemo(() => {
    if (!participant) return [];
    return participant.purchases.filter((p) => {
      if (!p.created_at) return yearFilter === CURRENT_YEAR;
      return new Date(p.created_at).getFullYear() === yearFilter;
    });
  }, [participant, yearFilter]);

  const filteredTotal = filteredPurchases.reduce((s, p) => s + Number(p.price), 0);

  return (
    <Dialog
      open={!!participant}
      onOpenChange={(open) => {
        if (!open) { onClose(); setEditingId(null); }
      }}
    >
      <DialogContent className="bg-[#1a1a2e] border-white/10 max-w-[94vw] sm:max-w-5xl w-[94vw] max-h-[85vh] flex flex-col p-0 overflow-hidden">

        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-4">
              {participant?.avatar_url && (
                <img
                  src={participant.avatar_url}
                  alt=""
                  className="w-14 h-14 rounded-full object-cover ring-2 ring-white/20 flex-shrink-0"
                />
              )}
              <div className="min-w-0">
                <span className="text-xl sm:text-2xl font-bold block truncate">{participant?.name}</span>
                <div className="flex items-center gap-3 flex-wrap mt-0.5">
                  <span className="text-green-400 text-base font-semibold">
                    ${filteredTotal.toFixed(2)} en {yearFilter}
                  </span>
                  <span className="text-white/40 text-sm">
                    {filteredPurchases.length} juego{filteredPurchases.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>

          {/* Year tabs */}
          {availableYears.length > 0 && (
            <div className="flex gap-2 mt-3 flex-wrap">
              {availableYears.map((y) => (
                <button
                  key={y}
                  onClick={() => setYearFilter(y)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                    yearFilter === y
                      ? "bg-blue-500 text-white"
                      : "bg-white/10 text-white/50 hover:bg-white/20 hover:text-white"
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Game grid */}
        <div className="overflow-y-auto flex-1 px-4 py-4">
          {filteredPurchases.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-white/30">
              <span className="text-4xl mb-3">🎮</span>
              <p className="text-sm">Sin juegos comprados en {yearFilter}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredPurchases.map((purchase) => (
                <div
                  key={purchase.id}
                  className="rounded-xl bg-white/5 border border-white/10 overflow-hidden group relative flex flex-col"
                >
                  {/* Cover image */}
                  <div className="relative">
                    <img
                      src={purchase.game_image || "/placeholder.svg"}
                      alt={purchase.game_name}
                      className="w-full h-28 sm:h-36 object-cover"
                      onError={(e) => { e.currentTarget.src = "/placeholder.svg"; }}
                    />

                    {/* Admin overlay */}
                    {isAdmin && editingId !== purchase.id && (
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <a
                          href={`https://store.steampowered.com/app/${purchase.game_appid}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setEditingId(purchase.id); }}
                          className="p-1.5 rounded-md bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 hover:text-blue-300 transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemovePurchase(purchase.id);
                            if (participant!.purchases.length <= 1) {
                              onLocalUpdate(null);
                            } else {
                              onLocalUpdate({
                                ...participant!,
                                purchases: participant!.purchases.filter((p) => p.id !== purchase.id),
                                total: participant!.total - Number(purchase.price),
                              });
                            }
                          }}
                          className="p-1.5 rounded-md bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    {/* Non-admin link */}
                    {!isAdmin && purchase.game_appid && (
                      <a
                        href={`https://store.steampowered.com/app/${purchase.game_appid}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-black/60 text-white/50 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-2.5 flex flex-col gap-1 flex-1">
                    <p className="text-white text-xs font-semibold truncate leading-tight" title={purchase.game_name}>
                      {purchase.game_name}
                    </p>

                    {isAdmin && editingId === purchase.id ? (
                      <PriceEditor
                        initialValue={Number(purchase.price)}
                        onSave={(price) => { onUpdatePrice(purchase.id, price); setEditingId(null); }}
                        onCancel={() => setEditingId(null)}
                      />
                    ) : (
                      <div className="flex items-center justify-between mt-auto pt-1">
                        <div className="flex items-center gap-1 text-green-400">
                          <DollarSign className="h-3 w-3 flex-shrink-0" />
                          <span
                            className={`text-sm font-bold ${isAdmin ? "cursor-pointer hover:text-green-300" : ""}`}
                            onClick={() => { if (isAdmin) setEditingId(purchase.id); }}
                          >
                            {Number(purchase.price).toFixed(2)}
                          </span>
                        </div>
                        {purchase.created_at && (
                          <div className="flex items-center gap-1 text-white/35">
                            <Calendar className="h-3 w-3 flex-shrink-0" />
                            <span className="text-[10px]">{formatDate(purchase.created_at)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
