import { useState } from "react";
import { silhouetteCategoryKey } from "@/lib/silhouetteLibrary";

export default function SilhouetteCategoryInput({ value, onChange, categories, onAddCategory, silhouetteName }: {
  value: string;
  onChange: (value: string) => void;
  categories: string[];
  onAddCategory?: (name: string) => Promise<string>;
  silhouetteName?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Use the saved spelling for a legacy fit until the admin chooses a new category.
  const options = value
    ? [value, ...categories.filter((category) => silhouetteCategoryKey(category) !== silhouetteCategoryKey(value))]
    : categories;

  async function saveCategory() {
    if (!onAddCategory || !name.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      onChange(await onAddCategory(name));
      setAdding(false);
      setName("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the category.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <label className="block text-xs text-gray-500">
        <span className={silhouetteName ? "sr-only" : undefined}>
          {silhouetteName ? `Category for ${silhouetteName}` : "Silhouette category"}
        </span>
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-1 w-full border border-gray-200 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:border-gray-500"
        >
          <option value="">No category</option>
          {options.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>
      {onAddCategory && !adding && (
        <button type="button" onClick={() => setAdding(true)} className="mt-2 text-xs font-medium text-blue-700 underline cursor-pointer">
          Add category
        </button>
      )}
      {adding && (
        <div className="mt-2">
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="New silhouette category name"
              placeholder="Category name"
              maxLength={60}
              value={name}
              disabled={saving}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void saveCategory();
                }
              }}
              className="min-w-28 flex-1 rounded border border-gray-200 px-3 py-2 text-sm"
            />
            <button type="button" onClick={saveCategory} disabled={saving || !name.trim()}
              className="rounded bg-gray-900 px-3 py-2 text-xs text-white disabled:opacity-50">
              {saving ? "Saving..." : "Save category"}
            </button>
            <button type="button" onClick={() => { setAdding(false); setName(""); setError(""); }} disabled={saving}
              className="px-2 py-2 text-xs text-gray-600">
              Cancel
            </button>
          </div>
          {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
