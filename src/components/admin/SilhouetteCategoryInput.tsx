export default function SilhouetteCategoryInput({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs text-gray-500">
      Silhouette category (optional)
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full border border-gray-200 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:border-gray-500"
      >
        <option value="">Not specified</option>
        <option value="Men">Men</option>
        <option value="Women">Women</option>
      </select>
    </label>
  );
}
