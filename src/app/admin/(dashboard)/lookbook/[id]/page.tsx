"use client";

import { useState, useRef, useEffect, use } from "react";
import { ArrowLeft, Upload } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import StickySaveBar from "@/components/admin/StickySaveBar";
import FileErrorModal from "@/components/admin/FileErrorModal";

export default function EditLookbookItem({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [fileError, setFileError] = useState<string | null>(null);
  
  const [title, setTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [loadedItemId, setLoadedItemId] = useState<string | null>(null);
  const [slot, setSlot] = useState<{ setNumber: number; slotNumber: number } | null>(null);
  
  const [products, setProducts] = useState<{ id: string; slug: string; name: string }[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/products")
      .then(res => res.json())
      .then(data => setProducts(Array.isArray(data) ? data : []))
      .catch(console.error);

    fetch(`/api/lookbook/${id}`, { cache: "no-store", signal: controller.signal })
      .then(res => {
        if (!res.ok) {
          toast.error("Item not found");
          router.push("/admin/lookbook");
          return;
        }
        return res.json();
      })
      .then(data => {
        if (controller.signal.aborted || !data) return;
        setTitle(data.title || "");
        setLinkUrl(data.linkUrl || "");
        setImageUrl(data.imageUrl || "");
        setIsPublished(data.isPublished ?? true);
        setSlot({ setNumber: data.setNumber, slotNumber: data.slotNumber });
        setLoadedItemId(id);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        console.error(err);
        router.push("/admin/lookbook");
      })
      .finally(() => { if (!controller.signal.aborted) setFetching(false); });
    return () => controller.abort();
  }, [id, router]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (file.size > 2 * 1024 * 1024) {
      setFileError("The selected image exceeds the 2MB size limit. Please choose a smaller image under 2MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      
      const data = await res.json();
      if (data.success) {
        setImageUrl(data.url);
      } else {
        console.error("Upload error:", data);
        toast.error(data.message || "Upload failed");
      }
    } catch (error) {
      console.error("Upload failed", error);
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || uploading || loadedItemId !== id) return;
    if (!imageUrl) {
      toast.error("Please upload an image first");
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`/api/lookbook/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          linkUrl,
          imageUrl,
          isPublished
        }),
      });

      if (res.ok) {
        toast.success("Lookbook item updated successfully!");
        router.push("/admin/lookbook");
        router.refresh();
      } else {
        toast.error("Failed to update");
      }
    } catch (error) {
      console.error("Save failed", error);
      toast.error("Failed to update");
    } finally {
      setLoading(false);
    }
  };

  if (fetching || loadedItemId !== id) {
    return <div className="p-8 text-center text-gray-500">Loading item...</div>;
  }

  return (
    <form id="lookbook-form" onSubmit={handleSubmit} className="p-8 max-w-4xl mx-auto w-full">
      {/* Header Banner (Normal flow, not sticky) */}
      <div className="pb-6 mb-8 border-b border-gray-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/lookbook" className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-gray-500 hover:text-gray-900 shadow-sm transition-colors border border-gray-100">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Edit Lookbook Image</h1>
            {slot && <p className="text-sm text-gray-500 mt-1">Set {slot.setNumber} · Slot {slot.slotNumber}{slot.slotNumber === 4 ? " (Wide)" : ""}</p>}
          </div>
        </div>
        <div className="flex gap-4">
          <button 
            type="submit"
            disabled={loading || uploading || !imageUrl}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-full text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-md shadow-blue-200"
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] flex flex-col md:flex-row gap-8">
        {/* Left: Image Upload */}
        <div className="w-full md:w-1/2">
          <h2 className="text-sm font-bold mb-4 text-gray-900">Photo</h2>
          {imageUrl ? (
            <div className={`${slot?.slotNumber === 4 ? "aspect-[16/9]" : "aspect-[3/4]"} relative rounded-2xl overflow-hidden border border-gray-200 bg-[#F8F9FD]`}>
              <Image src={imageUrl} alt="Uploaded" fill className="object-cover mix-blend-multiply" />
              <button 
                type="button"
                onClick={() => setImageUrl("")}
                className="absolute top-4 right-4 bg-white/90 text-red-500 text-xs px-3 py-1.5 rounded-full shadow-sm font-medium hover:bg-white transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-[3/4] border-2 border-dashed border-blue-200 rounded-2xl flex flex-col items-center justify-center text-blue-500 hover:bg-blue-50 transition-colors bg-[#F8F9FD]"
            >
              {uploading ? (
                <span className="text-sm font-semibold">Uploading & Optimizing...</span>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm mb-4 text-blue-500">
                    <Upload size={20} strokeWidth={2.5} />
                  </div>
                  <span className="text-sm font-semibold">Click to upload photo</span>
                  <span className="text-xs text-gray-400 mt-2 font-medium">JPEG or PNG (Max 2MB)</span>
                </>
              )}
            </button>
          )}
          <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
        </div>

        {/* Right: Details */}
        <div className="w-full md:w-1/2 flex flex-col gap-6">
          <h2 className="text-sm font-bold text-gray-900">Details</h2>
          
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] text-gray-500 font-semibold tracking-wide">Caption / Title (Optional)</label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Summer Collection Vibes"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all bg-[#F8F9FD]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] text-gray-500 font-semibold tracking-wide">Product Link (Optional)</label>
            <input 
              type="text" 
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="e.g. /product/linen-shirt"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all bg-[#F8F9FD]"
            />
            <p className="text-[11px] text-gray-400 mt-1">If provided, users can click the image to view the product.</p>
          </div>

          <div className="flex flex-col gap-1.5 mt-2">
            <label className="text-[12px] text-gray-500 font-semibold tracking-wide">Or Select a Product to Auto-fill</label>
            <select 
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all bg-[#F8F9FD]"
              onChange={(e) => {
                 if (e.target.value) {
                   setLinkUrl(e.target.value);
                 }
              }}
            >
              <option value="">Select a product...</option>
              {products.map(p => (
                <option key={p.id} value={`/product/${p.slug}`}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Floating Sticky Save Bar */}
      <StickySaveBar
        formId="lookbook-form"
        saving={loading || uploading}
        label="Save Changes"
        subtext="Lookbook Image"
      />

      <FileErrorModal error={fileError} onClose={() => setFileError(null)} />
    </form>
  );
}
