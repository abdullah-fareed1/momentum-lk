import React, { useState } from "react";
import { 
  Plus, 
  Trash2, 
  SlidersHorizontal,
  FolderPlus,
  Compass,
  Palette,
  Check,
  Tag,
  Clock,
  User,
  Briefcase,
  Activity,
  BookOpen,
  Heart,
  Coins,
  X
} from "lucide-react";
import { Category } from "../types";

// Palette choices for premium colors
export const COLOR_PALETTE = [
  { value: "#6366f1", label: "Indigo" },
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Emerald" },
  { value: "#84cc16", label: "Lime" },
  { value: "#a855f7", label: "Purple" },
  { value: "#ec4899", label: "Pink" },
  { value: "#ef4444", label: "Red" },
  { value: "#f97316", label: "Orange" },
  { value: "#f59e0b", label: "Amber" },
  { value: "#14b8a6", label: "Teal" },
  { value: "#0ea5e9", label: "Sky" },
  { value: "#64748b", label: "Slate" }
];

// Icons list mapping
export const ICON_CHOICES = [
  { name: "Briefcase", icon: Briefcase },
  { name: "User", icon: User },
  { name: "Activity", icon: Activity },
  { name: "BookOpen", icon: BookOpen },
  { name: "Heart", icon: Heart },
  { name: "Coins", icon: Coins },
  { name: "Clock", icon: Clock },
];

interface CategoriesViewProps {
  categories: Category[];
  onCreateCategory: (catData: { name: string; color: string; icon: string }) => void;
  onEditCategory: (id: string, catData: { name: string; color: string; icon: string }) => void;
  onDeleteCategory: (id: string) => void;
}

export default function CategoriesView({
  categories,
  onCreateCategory,
  onEditCategory,
  onDeleteCategory
}: CategoriesViewProps) {
  const [name, setName] = useState("");
  const [selectedColor, setSelectedColor] = useState("#6366f1");
  const [selectedIcon, setSelectedIcon] = useState("Briefcase");

  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingId) {
      onEditCategory(editingId, {
        name: name.trim(),
        color: selectedColor,
        icon: selectedIcon
      });
      setEditingId(null);
    } else {
      onCreateCategory({
        name: name.trim(),
        color: selectedColor,
        icon: selectedIcon
      });
    }

    // Reset fields
    setName("");
    setSelectedColor("#6366f1");
    setSelectedIcon("Briefcase");
  };

  const handleEditClick = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSelectedColor(cat.color);
    setSelectedIcon(cat.icon);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName("");
    setSelectedColor("#6366f1");
    setSelectedIcon("Briefcase");
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-50/60 dark:bg-slate-950/70 transition-colors duration-200 h-screen flex flex-col md:flex-row gap-6">
      
      {/* Left panel: List of Categories */}
      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Categories Directory
          </h2>
          <p className="text-xs text-slate-450 dark:text-slate-500 font-medium mt-1">
            Build and decorate project labels to classify scheduled routines.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categories.map((cat) => {
            const isEditingThis = editingId === cat.id;
            return (
              <div 
                key={cat.id} 
                className={`p-5 bg-white dark:bg-slate-900 border rounded-3xl flex flex-col justify-between gap-5 shadow-xs transition-all ${
                  isEditingThis 
                    ? "border-indigo-500 ring-1 ring-indigo-500" 
                    : "border-slate-100 dark:border-slate-850 hover:shadow-md"
                }`}
              >
                {/* Visual Label info */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      style={{ backgroundColor: `${cat.color}15`, color: cat.color }}
                      className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold"
                    >
                      {/* Dynamically search and render the icon */}
                      {(() => {
                        const iconObj = ICON_CHOICES.find(i => i.name === cat.icon);
                        const ActiveIcon = iconObj ? iconObj.icon : FolderPlus;
                        return <ActiveIcon className="w-5 h-5" />;
                      })()}
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 font-heading">
                        {cat.name}
                      </h4>
                      <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                        HEX: {cat.color.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <div 
                    style={{ backgroundColor: cat.color }}
                    className="w-3.5 h-3.5 rounded-full" 
                  />
                </div>

                {/* Controls Footer */}
                <div className="flex items-center justify-end gap-1.5 border-t border-slate-50 dark:border-slate-850 pt-3">
                  <button
                    id={`cat-edit-${cat.id}`}
                    onClick={() => handleEditClick(cat)}
                    disabled={isEditingThis}
                    className="px-3.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-all cursor-pointer flex items-center gap-1"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Adjust
                  </button>

                  <button
                    id={`cat-delete-${cat.id}`}
                    onClick={() => onDeleteCategory(cat.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                    title="Delete custom category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right panel: Static form to either Add Category or Edit selected category */}
      <div className="w-full md:w-96 border border-slate-200/60 dark:border-slate-850 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm flex flex-col h-fit shrink-0">
        <div className="border-b border-slate-50 dark:border-slate-850 pb-4 mb-5 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-705 dark:text-slate-300 font-heading">
              {editingId ? "Adjust Category" : "Establish Category"}
            </h4>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
              {editingId ? "Modify specific visual indices" : "Create standard label rules"}
            </p>
          </div>
          
          {editingId && (
            <button
              onClick={handleCancelEdit}
              className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-750 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Label Title */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" /> Category Name
            </label>
            <input
              id="cat-name-input"
              type="text"
              required
              placeholder="e.g., Household Chores"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Color Palettes Picker */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" /> Select Swatch Color
            </label>

            <div className="grid grid-cols-6 gap-2">
              {COLOR_PALETTE.map((col) => {
                const isSelected = selectedColor === col.value;
                return (
                  <button
                    id={`palette-color-${col.label}`}
                    key={col.value}
                    type="button"
                    onClick={() => setSelectedColor(col.value)}
                    style={{ backgroundColor: col.value }}
                    className="w-10 h-10 rounded-xl relative hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center text-white shrink-0 shadow-sm"
                    title={col.label}
                  >
                    {isSelected && <Check className="w-4 h-4 text-white drop-shadow-md" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icons Selection Picker */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" /> Select Display Icon
            </label>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {ICON_CHOICES.map((item) => {
                const IconComp = item.icon;
                const isSelected = selectedIcon === item.name;
                return (
                  <button
                    id={`icon-choice-${item.name}`}
                    key={item.name}
                    type="button"
                    onClick={() => setSelectedIcon(item.name)}
                    className={`p-3 rounded-xl flex items-center justify-center border transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                      isSelected 
                        ? "border-indigo-500 bg-indigo-50/25 text-indigo-600 dark:text-indigo-400 font-bold" 
                        : "border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-slate-450 hover:border-slate-300"
                    }`}
                  >
                    <IconComp className="w-4.5 h-4.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trigger Submissions buttons */}
          <button
            id="cat-submit-btn"
            type="submit"
            disabled={!name.trim()}
            className="w-full mt-4 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold tracking-tight shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {editingId ? "Save Adjusted Rules" : "Establish Category"}
          </button>
        </form>
      </div>

    </div>
  );
}
