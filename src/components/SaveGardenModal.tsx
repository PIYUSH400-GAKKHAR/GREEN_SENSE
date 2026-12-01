/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Sprout, Tag, FileText, Check } from "lucide-react";
import { PlantInfo } from "../types";

interface SaveGardenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (customName: string, notes?: string) => void;
  plantInfo: PlantInfo;
  image: string;
}

export const SaveGardenModal: React.FC<SaveGardenModalProps> = ({
  isOpen,
  onClose,
  onSave,
  plantInfo,
  image,
}) => {
  const [customName, setCustomName] = useState(plantInfo.commonName || "My Green Plant");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onSave(customName.trim(), notes.trim() || undefined);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142018]/55 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-[0_24px_60px_-15px_rgba(15,32,21,0.35)] border border-[#dfe6dc] relative overflow-hidden"
          >
            {/* Top header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#edf1eb] mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 border border-emerald-200/70 rounded-xl text-emerald-700">
                  <Sprout size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold text-[#1e2d24]">Add to My Garden</h3>
                  <p className="text-xs text-[#64756a]">Save and personalize your plant&apos;s profile</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full text-[#6c7d72] hover:text-[#1e2d24] hover:bg-[#f0f4ee] transition-colors duration-150 cursor-pointer"
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Plant Preview Pill */}
              <div className="flex items-center gap-4 p-3 bg-emerald-50/55 rounded-2xl border border-emerald-200/60">
                <img
                  src={image}
                  alt="Plant preview"
                  className="w-16 h-16 rounded-xl object-cover shadow-xs border border-white"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold text-emerald-700 uppercase tracking-widest">Species Detected</p>
                  <h4 className="text-sm font-bold text-[#1e2d24] truncate">{plantInfo.commonName}</h4>
                  <p className="text-xs italic text-[#5c6d62] truncate">{plantInfo.scientificName}</p>
                </div>
              </div>

              {/* Custom Name input */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#3d4d42]">
                  <Tag size={13} className="text-emerald-600" />
                  Custom Plant Name / Nickname
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Living Room Monstera, Kitchen Basil, Lucky Fern"
                  className="w-full px-4 py-3 rounded-xl border border-[#d5dfd2] bg-[#fafcf9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 text-sm text-[#1e2d24] transition-all duration-150"
                  required
                  autoFocus
                />
                <p className="text-[11px] text-[#78877d]">
                  Give your plant a friendly nickname so you can easily identify it in your garden.
                </p>
              </div>

              {/* Custom Notes input */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#3d4d42]">
                  <FileText size={13} className="text-emerald-600" />
                  Personal Care Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g., Placed near east-facing window; repotted in March..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#d5dfd2] bg-[#fafcf9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 text-sm text-[#1e2d24] transition-all duration-150 resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#edf1eb]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-full text-sm font-medium text-[#526358] hover:bg-[#eff4ed] transition-colors duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#233329] hover:bg-[#314539] text-white flex items-center gap-2 shadow-[0_6px_18px_-6px_rgba(24,42,30,0.4)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] cursor-pointer"
                >
                  <Check size={15} />
                  Save to My Garden
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
