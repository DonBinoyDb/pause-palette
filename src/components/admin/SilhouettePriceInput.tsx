export default function SilhouettePriceInput({ value, onChange }: {
  value: string | number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs text-gray-500">
      Silhouette price (₹, optional)
      <input
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Use product price"
        className="mt-1 w-full border border-gray-200 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:border-gray-500"
      />
      <span className="block mt-1 text-[11px]">Full price for this silhouette. Leave blank to use the product price.</span>
    </label>
  );
}
