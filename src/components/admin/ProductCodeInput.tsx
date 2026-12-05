"use client";

import { useEffect } from "react";
import { generateProductCode } from "@/lib/productCode";

export default function ProductCodeInput({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  useEffect(() => {
    if (!value.trim()) onChange(generateProductCode());
  }, [value, onChange]);

  return (
    <label className="block mb-4 text-xs text-gray-500">
      Product code (required)
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value.toUpperCase())}
        maxLength={64}
        pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
        placeholder="Automatically generated when saved"
        className="mt-1 block w-full rounded border border-gray-200 bg-white px-3 py-2 text-sm font-mono text-gray-900 focus:outline-none focus:border-gray-500"
      />
      <span className="block mt-1">Edit this unique code if needed. Clearing it restores an automatic code.</span>
    </label>
  );
}
