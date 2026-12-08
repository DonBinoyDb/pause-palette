"use client";

import AvailableSilhouettes from "@/components/admin/AvailableSilhouettes";
import CategorizeSilhouettes from "@/components/admin/CategorizeSilhouettes";
import { ProductSilhouette, silhouetteNameKey } from "@/lib/silhouetteLibrary";
import ProductCodeInput from "@/components/admin/ProductCodeInput";
import { getProductCode } from "@/lib/productCode";
import { hasInvalidSilhouettePrice } from "@/lib/silhouettePricing";
import SilhouetteCategoryInput from "@/components/admin/SilhouetteCategoryInput";
import { useSilhouetteCategories } from "@/lib/useSilhouetteCategories";
import SilhouettePriceInput from "@/components/admin/SilhouettePriceInput";

import { useState, useRef } from "react";
import { ArrowLeft, Upload, X, Trash2, Check, Eye, EyeOff, Info, Plus, Save, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Copy, RotateCw, Move } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StickySaveBar from "@/components/admin/StickySaveBar";
import AddProductVariantModal from "@/components/admin/AddProductVariantModal";
import { ImagePositionsMap, getImageObjectPosition } from "@/lib/imagePosition";

export default function EditProductForm({
  product,
  collections,
  categories
}: {
  product: any,
  collections: any[],
  categories: any[]
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const iconInputRef = useRef<HTMLInputElement>(null);
  const productId = product.id;
  const MAX_FILE_SIZE = 2 * 1024 * 1024;

  const [loading, setLoading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [iconUploading, setIconUploading] = useState(false);
  const [fitGuideUploading, setFitGuideUploading] = useState(false);

  const fitGuideInputRef = useRef<HTMLInputElement>(null);

  // Form Data
  const [productCode, setProductCode] = useState(getProductCode(product));
  const [name, setName] = useState(product.name || "");
  const [slug, setSlug] = useState(product.slug || "");
  const [description, setDescription] = useState(product.description || "");
  const [price, setPrice] = useState(product.price?.toString() || "");
  const [collectionId, setCollectionId] = useState(product.collectionId || "");

  const [categoryIds, setCategoryIds] = useState<string[]>(
    product.categories?.map((c: any) => c.id) || []
  );
  const [sizes, setSizes] = useState<string[]>(product.sizes || []);
  const [images, setImages] = useState<string[]>(product.images || []);
  const [isPublished, setIsPublished] = useState(product.isPublished || false);
  const [isNew, setIsNew] = useState(product.isNew ?? true);
  const [isOutOfStock, setIsOutOfStock] = useState(product.isOutOfStock || false);
  const [imageFit, setImageFit] = useState<"cover" | "contain" | "landscape">(
    product.imageFit === "landscape" ? "landscape" : product.imageFit === "contain" ? "contain" : "cover"
  );
  const [imagePositions, setImagePositions] = useState<ImagePositionsMap>(
    (product.imagePositions as ImagePositionsMap) || {}
  );
  const [adjustingIndex, setAdjustingIndex] = useState<number | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; startX: number; startY: number } | null>(null);

  const updateImagePosition = (src: string, x: number, y: number) => {
    setImagePositions((prev) => ({
      ...prev,
      [src]: {
        x: Math.round(Math.min(100, Math.max(0, x))),
        y: Math.round(Math.min(100, Math.max(0, y))),
      },
    }));
  };
  const [dispatchInfo, setDispatchInfo] = useState(product.dispatchInfo || "Thoughtfully made to order - Dispatches in 12-15 business days.");
  const [pendingRotations, setPendingRotations] = useState<Record<number, number>>({});
  const [rotatingIndex, setRotatingIndex] = useState<number | null>(null);
  const [variantRotatingKey, setVariantRotatingKey] = useState<string | null>(null);

  const [fitGuideDescription, setFitGuideDescription] = useState(product.fitGuideDescription || "");
  const [fitGuideImage, setFitGuideImage] = useState(product.fitGuideImage || "");

  // Fits
  const [hasSilhouette, setHasSilhouette] = useState(product.hasSilhouette || false);
  const [fits, setFits] = useState<ProductSilhouette[]>(Array.isArray(product.fits) ? product.fits : []);

  // Accordions
  const defaultAccordions = [
    { title: "Size & Fit", content: "" },
    { title: "The Fabric", content: "" },
    { title: "Care", content: "" },
    { title: "Returns & Exchanges", content: "" },
  ];
  const [accordions, setAccordions] = useState<{ title: string, content: string }[]>(
    Array.isArray(product.accordions) && product.accordions.length > 0
      ? product.accordions
      : defaultAccordions
  );

  // Colors
  const savedColors = Array.isArray(product.colors) ? product.colors : [];
  const mainColorItem = savedColors.find((c: any) => c.isMain);
  const additionalColors = savedColors.filter((c: any) => !c.isMain);

  const [mainColorName, setMainColorName] = useState(mainColorItem ? mainColorItem.name : "Original");
  const [colors, setColors] = useState<{ name: string, hex: string, images: string[] }[]>(additionalColors);
  const [newColorName, setNewColorName] = useState("");
  const colorInputRefs = useRef<{ [key: number]: HTMLInputElement | null }>({});
  const [colorUploading, setColorUploading] = useState<{ [key: number]: boolean }>({});

  // UI State
  const [openAccordion, setOpenAccordion] = useState<number | null>(null);
  const [isSilhouetteModalOpen, setIsSilhouetteModalOpen] = useState(false);
  const { categories: silhouetteCategories, categoryError, retryCategories, addCategory } =
    useSilhouetteCategories(isSilhouetteModalOpen);
  const [isAddFromProductModalOpen, setIsAddFromProductModalOpen] = useState(false);
  const [newFitName, setNewFitName] = useState("");
  const [newFitPrice, setNewFitPrice] = useState("");
  const [newFitCategory, setNewFitCategory] = useState("");
  const [newFitIconUrl, setNewFitIconUrl] = useState("");
  const [newFitImageUrl, setNewFitImageUrl] = useState("");
  const [newFitGuideImageUrl, setNewFitGuideImageUrl] = useState("");
  const [newFitDesc, setNewFitDesc] = useState("");
  const [newFitNote, setNewFitNote] = useState("");
  const [uploadingFitCardIndex, setUploadingFitCardIndex] = useState<number | null>(null);
  const [uploadingFitCardFitGuideIndex, setUploadingFitCardFitGuideIndex] = useState<number | null>(null);
  const [fitImageUploading, setFitImageUploading] = useState(false);
  const [fitGuideImageUploading, setFitGuideImageUploading] = useState(false);
  const fitImageInputRef = useRef<HTMLInputElement>(null);
  const fitGuideImageInputRef = useRef<HTMLInputElement>(null);

  const handleAddVariantFromExisting = (variant: {
    name: string;
    hex: string;
    images: string[];
    existingProductId?: string;
    productSlug?: string;
  }) => {
    setColors((prev) => [...prev, variant]);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, ""));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check all files for 2MB limit
    for (let i = 0; i < files.length; i++) {
      if (files[i].size > MAX_FILE_SIZE) {
        toast.error(`File ${files[i].name} exceeds the 2MB limit. Please choose smaller images.`);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
    }

    setUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (data.success) {
          setImages(prev => [...prev, data.url]);
        }
      }
    } catch (error) {
      console.error("Upload failed", error);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size exceeds the 2MB limit. Please choose a smaller icon.");
      if (iconInputRef.current) iconInputRef.current.value = "";
      return;
    }

    setIconUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        setNewFitIconUrl(data.url);
      }
    } catch (error) {
      console.error("Icon upload failed", error);
    } finally {
      setIconUploading(false);
      if (iconInputRef.current) iconInputRef.current.value = "";
    }
  };

  const handleFitGuideUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size exceeds the 2MB limit.");
      if (fitGuideInputRef.current) fitGuideInputRef.current.value = "";
      return;
    }

    setFitGuideUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) setFitGuideImage(data.url);
    } catch (error) {
      console.error("Fit Guide Image upload failed", error);
    } finally {
      setFitGuideUploading(false);
      if (fitGuideInputRef.current) fitGuideInputRef.current.value = "";
    }
  };

  const handleNewFitImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size exceeds the 2MB limit.");
      if (fitImageInputRef.current) fitImageInputRef.current.value = "";
      return;
    }

    setFitImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        setNewFitImageUrl(data.url);
        toast.success("Silhouette image uploaded!");
      }
    } catch (error) {
      console.error("Silhouette image upload failed", error);
      toast.error("Failed to upload silhouette image");
    } finally {
      setFitImageUploading(false);
      if (fitImageInputRef.current) fitImageInputRef.current.value = "";
    }
  };

  const handleNewFitGuideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size exceeds the 2MB limit.");
      if (fitGuideImageInputRef.current) fitGuideImageInputRef.current.value = "";
      return;
    }

    setFitGuideImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        setNewFitGuideImageUrl(data.url);
        toast.success("Silhouette Fit Guide image uploaded!");
      }
    } catch (error) {
      console.error("Fit Guide image upload failed", error);
      toast.error("Failed to upload Fit Guide image");
    } finally {
      setFitGuideImageUploading(false);
      if (fitGuideImageInputRef.current) fitGuideImageInputRef.current.value = "";
    }
  };

  const handleUploadFitCardImage = async (index: number, e: React.ChangeEvent<HTMLInputElement>, field: "image" | "iconUrl" = "image") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size exceeds the 2MB limit.");
      e.target.value = "";
      return;
    }

    setUploadingFitCardIndex(index);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        setFits(prev => prev.map((item, i) => i === index ? { ...item, [field]: data.url } : item));
        toast.success(field === "iconUrl" ? "Silhouette badge updated!" : "Silhouette image updated!");
      } else {
        toast.error(data.message || "Failed to upload image");
      }
    } catch (error) {
      console.error("Silhouette card image upload failed", error);
      toast.error("Failed to upload image");
    } finally {
      setUploadingFitCardIndex(null);
      e.target.value = "";
    }
  };

  const handleUploadFitCardFitGuideImage = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size exceeds the 2MB limit.");
      e.target.value = "";
      return;
    }

    setUploadingFitCardFitGuideIndex(index);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        setFits(prev => prev.map((item, i) => i === index ? { ...item, fitGuideImage: data.url } : item));
        toast.success("Silhouette Fit Guide image updated!");
      }
    } catch (error) {
      console.error("Fit guide image upload failed", error);
      toast.error("Failed to upload Fit Guide image");
    } finally {
      setUploadingFitCardFitGuideIndex(null);
      e.target.value = "";
    }
  };

  const addAvailableSilhouette = (silhouette: ProductSilhouette) => {
    setFits((previous) => previous.some((fit) => silhouetteNameKey(fit.name) === silhouetteNameKey(silhouette.name))
      ? previous : [...previous, { ...silhouette }]);
  };

  const addFit = () => {
    if (!newFitName.trim()) {
      toast.error("Please provide a name for the new silhouette.");
      return;
    }
    if (newFitPrice !== "" && (!Number.isFinite(Number(newFitPrice)) || Number(newFitPrice) < 0)) {
      toast.error("Please enter a valid silhouette price.");
      return;
    }
    setFits([
      ...fits,
      {
        name: newFitName.trim(),
        ...(newFitCategory ? { category: newFitCategory } : {}),
        ...(newFitPrice !== "" ? { price: Number(newFitPrice) } : {}),
        iconUrl: newFitIconUrl || "",
        image: newFitImageUrl || "",
        fitGuideImage: newFitGuideImageUrl || "",
        description: newFitDesc.trim(),
        fitGuideDescription: newFitNote.trim(),
      },
    ]);
    setNewFitName("");
    setNewFitPrice("");
    setNewFitCategory("");
    setNewFitIconUrl("");
    setNewFitImageUrl("");
    setNewFitGuideImageUrl("");
    setNewFitDesc("");
    setNewFitNote("");
    toast.success("Silhouette added!");
  };

  const removeFit = (index: number) => {
    setFits(prev => prev.filter((_, i) => i !== index));
  };

  const addColor = () => {
    if (!newColorName.trim()) {
      toast.error("Please provide a name.");
      return;
    }
    setColors(prev => [...prev, { name: newColorName, hex: "#000000", images: [] }]);
    setNewColorName("");
  };

  const removeColor = (index: number) => {
    setColors(prev => prev.filter((_, i) => i !== index));
  };

  const handleColorImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check sizes
    for (let i = 0; i < files.length; i++) {
      if (files[i].size > MAX_FILE_SIZE) {
        toast.error(`File ${files[i].name} exceeds the 2MB limit.`);
        if (colorInputRefs.current[index]) colorInputRefs.current[index]!.value = "";
        return;
      }
    }

    setColorUploading(prev => ({ ...prev, [index]: true }));
    try {
      const newImageUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (data.success) {
          newImageUrls.push(data.url);
        }
      }

      setColors(prev => {
        const next = [...prev];
        next[index] = {
          ...next[index],
          images: [...next[index].images, ...newImageUrls]
        };
        return next;
      });
    } catch (error) {
      console.error("Color image upload failed", error);
    } finally {
      setColorUploading(prev => ({ ...prev, [index]: false }));
      if (colorInputRefs.current[index]) colorInputRefs.current[index]!.value = "";
    }
  };

  const removeColorImage = (colorIndex: number, imageIndex: number) => {
    setColors(prev => {
      const next = [...prev];
      next[colorIndex] = {
        ...next[colorIndex],
        images: next[colorIndex].images.filter((_, i) => i !== imageIndex)
      };
      return next;
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setPendingRotations(prev => {
      const copy = { ...prev };
      delete copy[index];
      return copy;
    });
  };

  const handleRotateImage = (idx: number) => {
    setPendingRotations((prev) => {
      const current = prev[idx] || 0;
      const nextAngle = (current + 90) % 360;
      return { ...prev, [idx]: nextAngle };
    });
  };

  const handleApplyRotation = async (idx: number) => {
    const angle = pendingRotations[idx] || 0;
    if (!angle || angle === 0) return;
    const currentUrl = images[idx];
    if (!currentUrl) return;

    try {
      setRotatingIndex(idx);
      toast.loading(`Applying ${angle}° rotation...`, { id: `rot-${idx}` });

      const res = await fetch("/api/admin/rotate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: currentUrl,
          degrees: angle,
        }),
      });

      const data = await res.json();
      if (!data.success || !data.url) {
        throw new Error(data.message || "Rotation failed");
      }

      setImages((prev) => {
        const next = [...prev];
        next[idx] = data.url;
        return next;
      });

      setPendingRotations((prev) => {
        const copy = { ...prev };
        delete copy[idx];
        return copy;
      });

      toast.success("Image rotation applied!", { id: `rot-${idx}` });
    } catch (err: any) {
      toast.error(err.message || "Failed to rotate image", { id: `rot-${idx}` });
    } finally {
      setRotatingIndex(null);
    }
  };

  const handleRotateVariantImage = async (colorIdx: number, imgIdx: number) => {
    const key = `${colorIdx}-${imgIdx}`;
    const currentUrl = colors[colorIdx]?.images?.[imgIdx];
    if (!currentUrl) return;

    try {
      setVariantRotatingKey(key);
      toast.loading("Rotating variant image (90°)...", { id: `rot-v-${key}` });

      const res = await fetch("/api/admin/rotate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: currentUrl,
          degrees: 90,
        }),
      });

      const data = await res.json();
      if (!data.success || !data.url) {
        throw new Error(data.message || "Rotation failed");
      }

      setColors((prev) => {
        const next = [...prev];
        const nextImgs = [...next[colorIdx].images];
        nextImgs[imgIdx] = data.url;
        next[colorIdx] = { ...next[colorIdx], images: nextImgs };
        return next;
      });

      toast.success("Variant image rotated 90°!", { id: `rot-v-${key}` });
    } catch (err: any) {
      toast.error(err.message || "Failed to rotate variant image", { id: `rot-v-${key}` });
    } finally {
      setVariantRotatingKey(null);
    }
  };

  const moveImage = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === images.length - 1) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    setImages(prev => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  };

  const setAsCoverImage = (index: number) => {
    if (index === 0) return;
    setImages(prev => {
      const next = [...prev];
      const [selected] = next.splice(index, 1);
      next.unshift(selected);
      return next;
    });
  };

  const moveColorImage = (colorIndex: number, imageIndex: number, direction: "left" | "right") => {
    setColors(prev => {
      const next = [...prev];
      const targetList = [...next[colorIndex].images];
      const targetIndex = direction === "left" ? imageIndex - 1 : imageIndex + 1;
      if (targetIndex < 0 || targetIndex >= targetList.length) return prev;
      const temp = targetList[imageIndex];
      targetList[imageIndex] = targetList[targetIndex];
      targetList[targetIndex] = temp;
      next[colorIndex] = {
        ...next[colorIndex],
        images: targetList,
      };
      return next;
    });
  };

  const toggleCategory = (id: string) => {
    if (categoryIds.includes(id)) {
      setCategoryIds(categoryIds.filter(item => item !== id));
    } else {
      setCategoryIds([...categoryIds, id]);
    }
  };

  const toggleSize = (s: string) => {
    if (sizes.includes(s)) {
      setSizes(sizes.filter(item => item !== s));
    } else {
      setSizes([...sizes, s]);
    }
  };

  const updateAccordion = (index: number, field: 'title' | 'content', value: string) => {
    const newAcc = [...accordions];
    newAcc[index][field] = value;
    setAccordions(newAcc);
  };

  const removeAccordion = (index: number) => {
    setAccordions(accordions.filter((_, i) => i !== index));
  };

  const addAccordion = () => {
    setAccordions([...accordions, { title: "New Detail", content: "" }]);
    setOpenAccordion(accordions.length);
  };

  const handleSave = async (publishOverride?: boolean) => {
    if (!name.trim()) {
      toast.error("Please enter a product name.");
      return;
    }
    if (!price || isNaN(parseFloat(price))) {
      toast.error("Please enter a valid price.");
      return;
    }

    if (hasInvalidSilhouettePrice(fits)) {
      toast.error("Please enter valid silhouette prices.");
      return;
    }

    setLoading(true);
    const publishStatus = publishOverride !== undefined ? publishOverride : isPublished;
    setIsPublished(publishStatus);

    try {
      // Commit any pending image rotations in a single physical pass before saving
      let finalImages = [...images];
      const pendingIndices = Object.keys(pendingRotations)
        .map(Number)
        .filter((i) => (pendingRotations[i] || 0) > 0 && finalImages[i]);

      if (pendingIndices.length > 0) {
        toast.loading("Applying pending image rotations...", { id: "pending-rot" });
        for (const idx of pendingIndices) {
          const angle = pendingRotations[idx];
          try {
            const rotRes = await fetch("/api/admin/rotate-image", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                imageUrl: finalImages[idx],
                degrees: angle,
              }),
            });
            const rotData = await rotRes.json();
            if (rotData.success && rotData.url) {
              finalImages[idx] = rotData.url;
            }
          } catch (rotErr) {
            console.error("Failed auto-rotating image on save:", rotErr);
          }
        }
        toast.dismiss("pending-rot");
        setImages(finalImages);
        setPendingRotations({});
      }

      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          productCode,
          slug,
          description,
          price,
          collectionId,
          categoryIds,
          sizes,
          hasSilhouette,
          fits,
          accordions,
          isPublished: publishStatus,
          isNew,
          isOutOfStock,
          imageFit,
          dispatchInfo,
          images: finalImages,
          imagePositions,
          fitGuideDescription,
          fitGuideImage,
          colors: [
            { name: mainColorName, hex: "#000000", images: finalImages, isMain: true },
            ...colors
          ]
        }),
      });

      if (res.ok) {
        const savedProduct = await res.json();
        setProductCode(getProductCode(savedProduct));
        toast.success(publishStatus ? "Product published successfully!" : "Product saved as draft!");
        router.refresh();
      } else {
        const errJson = await res.json().catch(() => null);
        console.error("PUT product failed:", errJson);
        toast.error(errJson?.error || "Failed to update product");
      }
    } catch (error) {
      console.error("Save failed", error);
      toast.error("Failed to update product");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSave(true);
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this product?")) {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
        if (res.ok) {
          toast.success("Product deleted successfully!");
          router.push("/admin/products");
          router.refresh();
        } else {
          toast.error("Failed to delete product");
        }
      } catch (error) {
        console.error("Delete failed", error);
        toast.error("Failed to delete product");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDuplicate = async () => {
    try {
      setDuplicating(true);
      toast.loading("Duplicating product as draft...", { id: "duplicate" });

      const res = await fetch(`/api/products/${product.id}/duplicate`, {
        method: "POST",
      });

      const data = await res.json();
      if (data.success && data.product) {
        toast.success("Product duplicated as draft! Opening editor...", { id: "duplicate" });
        router.push(`/admin/products/${data.product.id}/edit`);
      } else {
        toast.error(data.message || "Failed to duplicate product", { id: "duplicate" });
      }
    } catch (err) {
      console.error("Duplicate error:", err);
      toast.error("Failed to duplicate product", { id: "duplicate" });
    } finally {
      setDuplicating(false);
    }
  };

  const displayImages = images.length > 0 ? images : [""];

  return (
    <form id="edit-product-form" onSubmit={handleSubmit} className="w-full">

      {/* Admin Action Bar (Normal flow, not sticky) */}
      <div className="pb-6 mb-8 border-b border-[#E8E6E1] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/products" className="w-10 h-10 bg-white flex items-center justify-center text-gray-500 hover:text-black transition-colors border border-gray-200 rounded-sm">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="font-serif text-2xl text-gray-900 tracking-tight">WYSIWYG Editor</h1>
            <p className="text-gray-500 text-[10px] tracking-widest uppercase mt-1">Live Storefront Preview</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <button
            type="button"
            onClick={handleDuplicate}
            disabled={duplicating || loading}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[10px] tracking-[0.15em] uppercase text-gray-700 hover:text-black bg-white hover:bg-gray-50 border border-gray-200 transition-all rounded-sm font-medium shadow-2xs disabled:opacity-50"
            title="Duplicate product as draft"
          >
            <Copy size={13} /> {duplicating ? "Duplicating..." : "Duplicate"}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[10px] tracking-[0.15em] uppercase text-gray-500 hover:text-red-500 hover:bg-white border border-transparent hover:border-red-200 transition-all rounded-sm font-medium"
          >
            <Trash2 size={13} /> Delete
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/products")}
            className="px-6 py-2.5 text-[10px] tracking-[0.15em] uppercase text-gray-700 hover:bg-gray-100 border border-gray-200 transition-colors rounded-sm font-medium"
          >
            Cancel
          </button>
          <div className="flex items-center bg-white border border-gray-200 rounded-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setIsPublished(true)}
              className={`px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase flex items-center gap-1.5 transition-colors ${isPublished ? 'bg-green-50 text-green-700' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Eye size={13} /> Active
            </button>
            <div className="w-px h-full bg-gray-200" />
            <button
              type="button"
              onClick={() => setIsPublished(false)}
              className={`px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase flex items-center gap-1.5 transition-colors ${!isPublished ? 'bg-gray-100 text-gray-800' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <EyeOff size={13} /> Draft
            </button>
          </div>

          <div className="flex items-center bg-white border border-gray-200 rounded-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setIsNew(!isNew)}
              className={`px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase flex items-center gap-1.5 transition-colors ${isNew ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Check size={13} className={isNew ? "opacity-100" : "opacity-0"} /> New In Tag
            </button>
          </div>

          <div className="flex items-center bg-white border border-gray-200 rounded-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setIsOutOfStock(false)}
              className={`px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase flex items-center gap-1.5 transition-colors cursor-pointer ${!isOutOfStock ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              In Stock
            </button>
            <div className="w-px h-full bg-gray-200" />
            <button
              type="button"
              onClick={() => setIsOutOfStock(true)}
              className={`px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase flex items-center gap-1.5 transition-colors cursor-pointer ${isOutOfStock ? 'bg-rose-50 text-rose-700 font-semibold' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              Out of Stock
            </button>
          </div>

            <div className="flex items-center bg-white border border-gray-200 rounded-sm overflow-hidden text-[10px] tracking-[0.12em] uppercase font-medium">
              <span className="px-2.5 py-2.5 text-gray-400 bg-gray-50 border-r border-gray-200 hidden sm:inline">Framing:</span>
              <button
                type="button"
                onClick={() => setImageFit("cover")}
                className={`px-3 py-2.5 transition-colors cursor-pointer ${imageFit === "cover" ? 'bg-[#2C2B29] text-white font-semibold' : 'text-gray-500 hover:bg-gray-50'}`}
                title="Standard Portrait 3:4 (Fill Frame)"
              >
                Portrait
              </button>
              <button
                type="button"
                onClick={() => setImageFit("contain")}
                className={`px-3 py-2.5 border-l border-gray-200 transition-colors cursor-pointer ${imageFit === "contain" ? 'bg-amber-600 text-white font-semibold' : 'text-gray-500 hover:bg-gray-50'}`}
                title="Full Garment 3:4 with Natural Margins"
              >
                Contain
              </button>
              <button
                type="button"
                onClick={() => setImageFit("landscape")}
                className={`px-3 py-2.5 border-l border-gray-200 transition-colors cursor-pointer ${imageFit === "landscape" ? 'bg-blue-600 text-white font-semibold' : 'text-gray-500 hover:bg-gray-50'}`}
                title="Landscape 4:3 Aspect Frame"
              >
                Landscape
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || uploading}
              className="px-6 py-2.5 text-[10px] tracking-[0.15em] uppercase bg-[#2C2B29] text-white hover:bg-black transition-colors rounded-sm flex items-center gap-2 shadow-sm disabled:opacity-50 font-semibold"
            >
              <Save size={13} />
              <span>{loading ? "SAVING..." : "SAVE CHANGES"}</span>
            </button>
          </div>
        </div>

        {/* Editor Canvas */}
        <div className="bg-white shadow-2xl rounded-md border border-gray-100 overflow-hidden mb-24 relative">

          {/* Fake Browser Header */}
          <div className="bg-gray-50 border-b border-gray-200 py-3 px-6 flex items-center gap-4">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400"></div>
              <div className="w-3 h-3 rounded-full bg-amber-400"></div>
              <div className="w-3 h-3 rounded-full bg-green-400"></div>
            </div>
            <div className="flex-1 bg-white border border-gray-200 rounded-md py-1.5 px-4 text-[10px] text-gray-400 font-mono flex items-center gap-2 max-w-sm mx-auto">
              <span>pause-palette.com/product/</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="bg-transparent border-none outline-none text-gray-700 w-full"
              />
            </div>
          </div>

          <div className="pt-16 pb-24 px-6 md:px-12 lg:px-16 w-full">

            <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">

              {/* Left: Images Section */}
              <div className="w-full lg:w-7/12 flex gap-4 md:gap-8">
                <div className="hidden md:flex flex-col gap-4 w-20 shrink-0 h-fit">
                  {displayImages.map((src, idx) => (
                    <div key={idx} className="aspect-[3/4] w-full relative bg-gray-100 cursor-pointer overflow-hidden border border-gray-200 group rounded-xs">
                      {src ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt="Thumb" className="object-cover w-full h-full" />
                          <span className="absolute bottom-1 left-1 bg-black/75 text-white text-[9px] font-mono px-1 rounded-xs">
                            {idx + 1}
                          </span>
                          {/* Thumbnail overlay with reorder arrows */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-between p-1 transition-opacity">
                            <div className="flex items-center gap-1">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); moveImage(idx, "up"); }}
                                  className="p-0.5 hover:bg-white/20 rounded-xs text-white"
                                  title="Move up"
                                >
                                  <ChevronUp size={14} />
                                </button>
                              )}
                              {idx < images.length - 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); moveImage(idx, "down"); }}
                                  className="p-0.5 hover:bg-white/20 rounded-xs text-white"
                                  title="Move down"
                                >
                                  <ChevronDown size={14} />
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                              className="p-1 hover:text-red-400 text-white transition-colors"
                              title="Remove image"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <Upload size={16} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex-1 flex flex-col gap-4">
                  {displayImages.map((src, idx) => (
                      <div
                        key={idx}
                        className={`w-full relative bg-gray-50 border border-gray-200 border-dashed group overflow-hidden transition-all duration-300 ${imageFit === "landscape" ? "aspect-[4/3]" : "aspect-[3/4]"
                          }`}
                      >
                        {src ? (
                          <>
                            <div
                              className={`w-full h-full flex items-center justify-center overflow-hidden ${
                                adjustingIndex === idx ? "cursor-grab active:cursor-grabbing select-none touch-none" : ""
                              }`}
                              onPointerDown={(e) => {
                                if (adjustingIndex !== idx) return;
                                e.currentTarget.setPointerCapture(e.pointerId);
                                const current = imagePositions[src] || { x: 50, y: 50 };
                                dragStartRef.current = {
                                  clientX: e.clientX,
                                  clientY: e.clientY,
                                  startX: current.x,
                                  startY: current.y,
                                };
                              }}
                              onPointerMove={(e) => {
                                if (adjustingIndex !== idx || !dragStartRef.current) return;
                                const dx = e.clientX - dragStartRef.current.clientX;
                                const dy = e.clientY - dragStartRef.current.clientY;
                                updateImagePosition(
                                  src,
                                  dragStartRef.current.startX - dx * 0.4,
                                  dragStartRef.current.startY - dy * 0.4
                                );
                              }}
                              onPointerUp={() => {
                                dragStartRef.current = null;
                              }}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={src}
                                alt={`Main ${idx + 1}`}
                                draggable={false}
                                style={{
                                  objectPosition: getImageObjectPosition(imagePositions, src) || "50% 50%",
                                  transform: pendingRotations[idx] ? `rotate(${pendingRotations[idx]}deg)` : undefined,
                                  transition: adjustingIndex === idx ? "none" : "transform 0.25s ease",
                                }}
                                className={`w-full h-full ${imageFit === "contain"
                                    ? "object-contain bg-white"
                                    : imageFit === "landscape"
                                      ? "object-contain bg-[#FBFBFA]"
                                      : "object-cover"
                                  }`}
                              />
                            </div>

                            {adjustingIndex === idx && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute inset-x-3 bottom-3 z-20 bg-white/95 backdrop-blur-md border border-gray-200 rounded-lg p-3 shadow-xl space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                                    <Move size={12} className="text-blue-600" /> Drag image or use sliders
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setAdjustingIndex(null)}
                                    className="px-2.5 py-1 bg-gray-900 text-white text-[10px] uppercase tracking-wider rounded-sm hover:bg-black cursor-pointer font-semibold"
                                  >
                                    Done
                                  </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {[
                                    { label: "Left", x: 0, y: 50 },
                                    { label: "Center", x: 50, y: 50 },
                                    { label: "Right", x: 100, y: 50 },
                                    { label: "Top", x: 50, y: 0 },
                                    { label: "Bottom", x: 50, y: 100 },
                                  ].map((preset) => (
                                    <button
                                      key={preset.label}
                                      type="button"
                                      onClick={() => updateImagePosition(src, preset.x, preset.y)}
                                      className="px-2 py-1 text-[10px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xs font-medium cursor-pointer"
                                    >
                                      {preset.label}
                                    </button>
                                  ))}
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-[10px] text-gray-600">
                                  <label className="flex flex-col gap-1">
                                    <span>Horizontal: {(imagePositions[src]?.x ?? 50)}%</span>
                                    <input
                                      type="range"
                                      min={0}
                                      max={100}
                                      value={imagePositions[src]?.x ?? 50}
                                      onChange={(e) =>
                                        updateImagePosition(src, Number(e.target.value), imagePositions[src]?.y ?? 50)
                                      }
                                      className="w-full accent-blue-600"
                                    />
                                  </label>
                                  <label className="flex flex-col gap-1">
                                    <span>Vertical: {(imagePositions[src]?.y ?? 50)}%</span>
                                    <input
                                      type="range"
                                      min={0}
                                      max={100}
                                      value={imagePositions[src]?.y ?? 50}
                                      onChange={(e) =>
                                        updateImagePosition(src, imagePositions[src]?.x ?? 50, Number(e.target.value))
                                      }
                                      className="w-full accent-blue-600"
                                    />
                                  </label>
                                </div>
                              </div>
                            )}

                              {/* Top-left: Position Badge, Cover Button & Pending Rotation Badge */}
                              <div className="absolute top-4 left-4 flex flex-wrap items-center gap-1.5 z-10">
                                <span className="bg-black/80 backdrop-blur-xs text-white text-[10px] font-mono uppercase px-2.5 py-1 rounded-sm shadow-xs font-semibold">
                                  {idx === 0 ? "★ Cover / 1st" : `#${idx + 1}`}
                                </span>
                                {idx === 0 && isOutOfStock && (
                                  <span className="bg-rose-600 text-white text-[10px] tracking-wider uppercase px-2.5 py-1 rounded-sm shadow-xs font-semibold">
                                    Out of Stock
                                  </span>
                                )}
                                {pendingRotations[idx] ? (
                                  <span className="bg-blue-600 text-white text-[10px] font-mono px-2 py-0.5 rounded-sm shadow-sm font-semibold flex items-center gap-1">
                                    <RotateCw size={10} />
                                    {pendingRotations[idx]}° (Pending)
                                  </span>
                                ) : null}
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setAsCoverImage(idx)}
                                    className="bg-white/95 hover:bg-black hover:text-white text-gray-800 text-[10px] tracking-wider uppercase px-2.5 py-1 rounded-sm shadow-md font-medium transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 cursor-pointer"
                                    title="Make this the first/cover image"
                                  >
                                    Make Cover
                                  </button>
                                )}
                              </div>

                              {/* Top-right: Adjust View, Rotate, Reorder & Delete Controls */}
                              <div className={`absolute top-2.5 right-2.5 md:top-4 md:right-4 flex flex-wrap justify-end items-center gap-1.5 z-10 transition-opacity ${adjustingIndex === idx ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100"}`}>
                                {/* Adjust View / Focal Point Button */}
                                <button
                                  type="button"
                                  onClick={() => setAdjustingIndex(adjustingIndex === idx ? null : idx)}
                                  title="Adjust visible image area (crop/pan)"
                                  className={`p-2 shadow-md rounded-full transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                                    adjustingIndex === idx
                                      ? "bg-blue-600 text-white"
                                      : "bg-white/95 hover:bg-blue-50 text-gray-700 hover:text-blue-600"
                                  }`}
                                >
                                  <Move size={16} />
                                </button>

                                {/* Rotate Button */}
                                <button
                                  type="button"
                                  onClick={() => handleRotateImage(idx)}
                                  disabled={rotatingIndex === idx || loading}
                                  title="Rotate 90° Clockwise"
                                  className="bg-white/95 hover:bg-blue-50 text-gray-700 hover:text-blue-600 p-2 shadow-md rounded-full transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer"
                                >
                                  <RotateCw size={16} className={rotatingIndex === idx ? "animate-spin text-blue-600" : ""} />
                                </button>

                                {/* Apply Rotation Button */}
                                {pendingRotations[idx] ? (
                                  <button
                                    type="button"
                                    onClick={() => handleApplyRotation(idx)}
                                    disabled={rotatingIndex === idx || loading}
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] uppercase tracking-wider font-semibold px-2 py-1.5 shadow-md rounded-sm transition-all cursor-pointer"
                                    title="Save physical rotation now"
                                  >
                                    {rotatingIndex === idx ? "Applying..." : "Apply"}
                                  </button>
                                ) : null}

                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => moveImage(idx, "up")}
                                    title="Move Image Up"
                                    className="bg-white/95 hover:bg-gray-100 text-gray-700 p-2 shadow-md rounded-full transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                  >
                                    <ChevronUp size={18} />
                                  </button>
                                )}
                                {idx < images.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => moveImage(idx, "down")}
                                    title="Move Image Down"
                                    className="bg-white/95 hover:bg-gray-100 text-gray-700 p-2 shadow-md rounded-full transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                  >
                                    <ChevronDown size={18} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeImage(idx)}
                                  title="Remove Image"
                                  className="bg-white/95 hover:bg-red-50 hover:text-red-500 text-gray-700 p-2 shadow-md rounded-full transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                >
                                  <X size={18} />
                                </button>
                              </div>
                            </>
                            ) : (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="absolute inset-0 w-full h-full flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                            >
                              {uploading ? (
                                <span className="text-[10px] tracking-[0.2em] uppercase">Uploading...</span>
                              ) : (
                                <>
                                  <Upload size={24} className="mb-4" />
                                  <span className="text-[10px] tracking-[0.2em] uppercase">Click to add hero image</span>
                                </>
                              )}
                            </button>
                    )}
                          </div>
                ))}

                        {displayImages.length < 5 && (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="aspect-[3/4] w-full relative bg-gray-50 border border-gray-200 border-dashed flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                          >
                            {uploading ? (
                              <span className="text-[10px] tracking-[0.2em] uppercase">Uploading...</span>
                            ) : (
                              <>
                                <Upload size={24} className="mb-4" />
                                <span className="text-[10px] tracking-[0.2em] uppercase">Add another image</span>
                              </>
                            )}
                          </button>
                        )}

                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageUpload}
                          accept="image/*"
                          multiple
                          className="hidden"
                        />

                        <div className="mt-4 flex flex-col gap-2 bg-gray-50 p-4 border border-gray-200 rounded-sm">
                          <label className="text-[11px] uppercase tracking-widest text-gray-500 font-medium">Main Images Variant Name</label>
                          <input
                            type="text"
                            value={mainColorName}
                            onChange={(e) => setMainColorName(e.target.value)}
                            placeholder="e.g. Original, Ivory, Default"
                            className="w-full text-sm font-medium text-gray-900 border border-gray-300 focus:border-gray-800 outline-none p-2 rounded-sm bg-white"
                          />
                          <p className="text-[10px] text-gray-400 italic">This name will be displayed for the main images color swatch on the product page.</p>
                        </div>
                      </div>
                    </div>

            {/* Right: Product Details */ }
                    < div className = "w-full lg:w-5/12 py-4" >

              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                placeholder="Product Name..."
                className="w-full font-serif text-3xl md:text-4xl text-gray-800 mb-2 border-b border-transparent hover:border-gray-200 focus:border-gray-400 focus:outline-none transition-colors bg-transparent p-0"
                required
              />

              <ProductCodeInput value={productCode} onChange={setProductCode} />

              <div className="flex items-center gap-3 mb-6 bg-gray-50 p-2 rounded-md border border-gray-100">
                <select
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
                  className="text-[10px] tracking-widest uppercase text-gray-600 bg-transparent border-none outline-none cursor-pointer"
                >
                  <option value="">+ SELECT COLLECTION</option>
                  {collections.map(col => (
                    <option key={col.id} value={col.id}>{col.name.toUpperCase()}</option>
                  ))}
                </select>

                <span className="text-gray-300">|</span>

                <div className="flex flex-wrap items-center gap-2">
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`px-3 py-1 text-[10px] tracking-widest uppercase transition-colors rounded-sm ${categoryIds.includes(cat.id) ? 'bg-[#2C2B29] text-white' : 'bg-transparent text-gray-500 hover:bg-gray-200'}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative mb-8 w-max">
                <span className="absolute left-0 top-1/2 -translate-y-1/2 font-garamond text-lg text-gray-700" style={{ fontFamily: "var(--font-body), 'EB Garamond', Garamond, serif" }}>₹</span>
                <input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  style={{ fontFamily: "var(--font-body), 'EB Garamond', Garamond, serif" }}
                  className="font-garamond text-lg text-gray-700 border-b border-transparent hover:border-gray-200 focus:border-gray-400 focus:outline-none bg-transparent pl-6 w-32 pb-0.5 transition-colors"
                  required
                />
              </div>

              {/* Sizes Selection & Fit Guide Editor */ }
                    < div className = "mb-6" >
                    <div className="flex justify-between items-end mb-4">
                      <div className="flex gap-2">
                        {["XS", "S", "M", "L", "XL", "XXL"].map(size => (
                          <button
                            type="button"
                            key={size}
                            onClick={() => toggleSize(size)}
                            className={`w-9 h-9 flex items-center justify-center text-xs border transition-colors ${sizes.includes(size) ? 'border-[#79A7D3] bg-[#79A7D3] text-white font-medium shadow-sm' : 'border-gray-200 text-gray-500 hover:border-gray-400'}`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>

                {/* Fit Guide Slider Content */ }
                    < div className = "bg-gray-50 p-4 rounded-md border border-gray-200" >
                  <p className="text-[11px] uppercase tracking-widest text-gray-500 mb-3 font-medium">Fit Guide Slider Content</p>

                  <div className="flex flex-col gap-4">
                    <textarea
                      value={fitGuideDescription}
                      onChange={(e) => setFitGuideDescription(e.target.value)}
                      placeholder="Enter the fit guide description for the side slider..."
                      className="w-full text-[12px] text-gray-600 border border-gray-300 focus:border-gray-800 outline-none p-3 rounded-sm min-h-[80px] bg-white resize-y"
                    />

                    <div className="flex items-center gap-4">
                      {fitGuideImage && (
                        <div className="relative w-16 h-20 bg-gray-100 border border-gray-200 rounded-sm overflow-hidden shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={fitGuideImage} alt="Fit Guide" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setFitGuideImage("")}
                            className="absolute inset-0 bg-white/50 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity"
                          >
                            <X size={16} className="text-red-500" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => fitGuideInputRef.current?.click()}
                        className="flex-1 py-3 border border-gray-300 border-dashed text-[11px] uppercase tracking-widest text-gray-500 hover:bg-gray-100 transition-colors bg-white rounded-sm flex items-center justify-center gap-2"
                      >
                        {fitGuideUploading ? "UPLOADING..." : (
                          <>
                            <Upload size={14} /> {fitGuideImage ? "Change Image" : "Upload Fit Guide Image"}
                          </>
                        )}
                      </button>
                      <input
                        type="file"
                        ref={fitGuideInputRef}
                        onChange={handleFitGuideUpload}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Color Variants Configuration */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-[11px] uppercase tracking-widest text-gray-500 font-medium">Additional Color Variants</p>
                </div>

                <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-4">
                  {colors.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No additional variants added yet.</p>
                  ) : (
                    <div className="space-y-6">
                      {colors.map((color, colorIdx) => (
                        <div key={colorIdx} className="bg-white border border-gray-200 p-4 rounded-md shadow-sm">
                          <div className="flex justify-between items-center mb-3 pb-3 border-b border-gray-100">
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-medium text-gray-900">{color.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeColor(colorIdx)}
                              className="text-red-500 hover:text-red-600 p-1"
                              title="Remove Color"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2 mb-3">
                            {color.images.map((img, imgIdx) => (
                              <div key={imgIdx} className="relative w-16 h-20 bg-gray-100 border border-gray-200 rounded-sm overflow-hidden group">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img} alt={`${color.name} ${imgIdx}`} className="w-full h-full object-cover" />
                                <span className="absolute bottom-0.5 left-0.5 bg-black/70 text-white text-[8px] font-mono px-1 rounded-xs">
                                  {imgIdx + 1}
                                </span>
                                <div className="absolute inset-0 bg-black/60 opacity-100 md:opacity-0 md:group-hover:opacity-100 flex items-center justify-between px-1 transition-opacity">
                                  {imgIdx > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => moveColorImage(colorIdx, imgIdx, "left")}
                                      className="text-white hover:text-gray-200 p-0.5"
                                      title="Move left"
                                    >
                                      <ChevronLeft size={14} />
                                    </button>
                                  ) : <span className="w-3" />}
                                  <button
                                    type="button"
                                    onClick={() => handleRotateVariantImage(colorIdx, imgIdx)}
                                    disabled={variantRotatingKey === `${colorIdx}-${imgIdx}`}
                                    className="text-white hover:text-blue-300 p-0.5 cursor-pointer"
                                    title="Rotate 90° Clockwise"
                                  >
                                    <RotateCw size={12} className={variantRotatingKey === `${colorIdx}-${imgIdx}` ? "animate-spin text-blue-300" : ""} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeColorImage(colorIdx, imgIdx)}
                                    className="text-white hover:text-red-400 p-0.5"
                                    title="Remove"
                                  >
                                    <X size={14} />
                                  </button>
                                  {imgIdx < color.images.length - 1 ? (
                                    <button
                                      type="button"
                                      onClick={() => moveColorImage(colorIdx, imgIdx, "right")}
                                      className="text-white hover:text-gray-200 p-0.5"
                                      title="Move right"
                                    >
                                      <ChevronRight size={14} />
                                    </button>
                                  ) : <span className="w-3" />}
                                </div>
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() => colorInputRefs.current[colorIdx]?.click()}
                              disabled={colorUploading[colorIdx]}
                              className="w-16 h-20 flex flex-col items-center justify-center gap-1 border border-gray-300 border-dashed rounded-sm bg-gray-50 hover:bg-gray-100 transition-colors disabled:opacity-50"
                            >
                              {colorUploading[colorIdx] ? (
                                <span className="text-[10px] text-gray-500 animate-pulse">Wait</span>
                              ) : (
                                <>
                                  <Upload size={14} className="text-gray-400" />
                                  <span className="text-[9px] uppercase tracking-wider text-gray-500">Upload</span>
                                </>
                              )}
                            </button>
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              ref={(el) => { colorInputRefs.current[colorIdx] = el }}
                              onChange={(e) => handleColorImageUpload(colorIdx, e)}
                              className="hidden"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        placeholder="Variant Name (e.g. Forest Green or Option A)"
                        className="flex-1 text-xs border border-gray-300 focus:border-gray-800 outline-none p-2 rounded-sm bg-white"
                      />
                      <button
                        type="button"
                        onClick={addColor}
                        className="bg-gray-800 text-white px-3 py-2 rounded-sm text-xs font-medium hover:bg-black transition-colors shrink-0"
                      >
                        Add Variant
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 border-t border-gray-200" />
                      <span className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">or</span>
                      <div className="flex-1 border-t border-gray-200" />
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsAddFromProductModalOpen(true)}
                      className="w-full py-2.5 px-3 border border-gray-300 hover:border-gray-900 bg-white hover:bg-gray-50 text-gray-800 text-xs tracking-wider uppercase font-medium rounded-sm flex items-center justify-center gap-2 transition-all shadow-2xs cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>Add from Existing Product</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Silhouette Editor */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] text-gray-500 italic">Prefer this illustration in another form? Choose from our available silhouettes.</p>
                  <label className="relative inline-flex items-center cursor-pointer scale-75">
                    <input type="checkbox" checked={hasSilhouette} onChange={(e) => setHasSilhouette(e.target.checked)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gray-800"></div>
                  </label>
                </div>

                {hasSilhouette && (
                  <button
                    type="button"
                    onClick={() => setIsSilhouetteModalOpen(true)}
                    className="w-full border border-gray-800 bg-white py-3 px-4 flex justify-between items-center text-sm text-gray-800 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <span className="mx-auto tracking-wide font-medium">
                      CONFIGURE SILHOUETTES ({fits.length})
                    </span>
                  </button>
                )}
              </div>

              {/* Dispatch / Made-to-Order Customization */}
              <div className="mb-6 p-4 bg-gray-50/80 border border-gray-200 rounded-lg text-left">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] uppercase tracking-wider text-gray-700 font-semibold flex items-center gap-1.5">
                    <span>📦</span> Dispatch / Made-to-Order Note
                  </label>
                  <span className="text-[10px] text-gray-400 font-mono">Product Page Text</span>
                </div>
                <input
                  type="text"
                  value={dispatchInfo}
                  onChange={(e) => setDispatchInfo(e.target.value)}
                  placeholder="Thoughtfully made to order - Dispatches in 12-15 business days."
                  className="w-full text-xs text-gray-700 italic bg-white border border-gray-300 focus:border-gray-900 focus:ring-1 focus:ring-gray-900 focus:outline-none rounded px-3 py-2 transition-all shadow-sm"
                  title="Customize the dispatch/made-to-order notice on the product page"
                />
                <p className="text-[10px] text-gray-400 mt-1.5 italic">
                  Displays on the product detail page right beneath the &quot;Add to Cart&quot; button.
                </p>
              </div>

              {/* Action Buttons: Save & Publish vs Save as Draft */}
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  disabled={loading || uploading}
                  className="flex-1 border border-gray-900 bg-gray-900 text-white font-serif text-xs tracking-[0.14em] uppercase py-2.5 px-4 hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <span>{loading ? "SAVING..." : "SAVE & PUBLISH"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  disabled={loading || uploading}
                  className="flex-1 border border-gray-300 bg-white text-gray-700 font-serif text-xs tracking-[0.14em] uppercase py-2.5 px-4 hover:bg-gray-50 hover:border-gray-400 transition-all disabled:opacity-50 flex items-center justify-center shadow-2xs cursor-pointer whitespace-nowrap"
                >
                  <span>SAVE AS DRAFT</span>
                </button>
              </div>

              {/* Description Input */}
              <div className="mb-10">
                <textarea
                  aria-label="Product description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the piece, the fabric, the feel..."
                  className="w-full text-[13px] text-gray-600 leading-relaxed border border-transparent hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 focus:outline-none p-4 -ml-4 transition-all min-h-[160px] resize-y rounded-md bg-transparent"
                />
              </div>

              {/* Accordions Editor */}
              <div className="border-t border-gray-200">
                {accordions.map((item, idx) => (
                  <div key={idx} className="border-b border-gray-200 group relative">
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(openAccordion === idx ? null : idx)}
                      className="w-full py-4 flex justify-between items-center text-left hover:bg-gray-50"
                    >
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateAccordion(idx, 'title', e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="text-[12px] tracking-wide text-gray-800 font-medium bg-transparent border-none outline-none focus:ring-1 focus:ring-gray-300 px-1 py-0.5 rounded-sm"
                        placeholder="Accordion Title"
                      />
                      <div className="flex items-center gap-4">
                        <span onClick={(e) => { e.stopPropagation(); removeAccordion(idx); }} className="text-red-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:scale-110 transition-all">
                          <Trash2 size={14} />
                        </span>
                        <span className="text-gray-400 text-sm font-light w-4 text-center">{openAccordion === idx ? '−' : '+'}</span>
                      </div>
                    </button>
                    {openAccordion === idx && (
                      <div className="pb-4 pr-8">
                        <textarea
                          value={item.content}
                          onChange={(e) => updateAccordion(idx, 'content', e.target.value)}
                          placeholder={`Enter details for ${item.title}...`}
                          className="w-full text-[12px] text-gray-500 leading-relaxed bg-gray-50 border border-gray-200 rounded-md p-3 min-h-[100px] outline-none focus:border-gray-400 resize-y"
                        />
                      </div>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addAccordion}
                  className="w-full py-4 flex items-center justify-center gap-2 text-[11px] text-gray-500 hover:text-gray-800 hover:bg-gray-50 transition-colors border-b border-gray-200 border-dashed"
                >
                  <Plus size={14} /> Add Detail Section
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Silhouette Selection Modal (Admin Experience) */}
      {isSilhouetteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsSilhouetteModalOpen(false)}></div>

          <div className="relative w-full max-w-2xl bg-[#FBF9F6] rounded-sm shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col">
            <button type="button" onClick={() => setIsSilhouetteModalOpen(false)} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 z-10 bg-white/50 rounded-full p-1">
              <X size={20} strokeWidth={1.5} />
            </button>

            <div className="px-8 py-10 flex-1">
              <h2 className="text-center font-serif text-xl tracking-widest text-gray-800 mb-2">CONFIGURE SILHOUETTES</h2>
              <p className="text-center text-sm text-gray-600 mb-10">Choose existing silhouettes or create new ones for this piece.</p>

              {categoryError && (
                <p role="alert" className="mb-4 text-sm text-red-700">
                  {categoryError}{" "}
                  <button type="button" className="underline cursor-pointer" onClick={retryCategories}>Retry</button>
                </p>
              )}

              <CategorizeSilhouettes fits={fits} categories={silhouetteCategories} setFits={setFits} />

              <AvailableSilhouettes
                selected={fits}
                onSelect={addAvailableSilhouette}
                categories={silhouetteCategories}
                excludeProductId={productId}
              />

              {/* Add New Fit Form */}
              <div className="mb-10 bg-white p-6 border border-gray-200 rounded-md shadow-sm">
                <h3 className="text-[10px] font-medium tracking-widest text-gray-500 mb-4 uppercase">Add New Silhouette</h3>
                <div className="flex flex-col md:flex-row items-start gap-6">

                  {/* Uploads: Icon & Full Silhouette Image */}
                  <div className="flex items-center gap-4 shrink-0">
                    {/* Small Icon / Badge */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => iconInputRef.current?.click()}
                        className="w-20 h-20 bg-gray-50 border border-gray-200 border-dashed flex flex-col items-center justify-center hover:bg-gray-100 hover:border-gray-400 transition-colors relative overflow-hidden"
                      >
                        {newFitIconUrl ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={newFitIconUrl} alt="Icon" className="w-full h-full object-contain p-2" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                              <Upload size={14} className="text-white" />
                            </div>
                          </>
                        ) : (
                          <>
                            {iconUploading ? (
                              <span className="text-[9px] uppercase text-gray-400">Wait...</span>
                            ) : (
                              <>
                                <Upload size={14} className="text-gray-400 mb-1" />
                                <span className="text-[8.5px] uppercase tracking-wider text-gray-400">Badge Icon</span>
                              </>
                            )}
                          </>
                        )}
                      </button>
                      <span className="text-[10px] text-gray-400 mt-1">Collar Icon</span>
                      <input type="file" ref={iconInputRef} onChange={handleIconUpload} accept="image/*" className="hidden" />
                    </div>

                    {/* 1st Image: Cut Photo */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => fitImageInputRef.current?.click()}
                        className="w-20 h-20 bg-gray-50 border border-gray-200 border-dashed flex flex-col items-center justify-center hover:bg-gray-100 hover:border-gray-400 transition-colors relative overflow-hidden"
                      >
                        {newFitImageUrl ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={newFitImageUrl} alt="Silhouette photo" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                              <Upload size={14} className="text-white" />
                            </div>
                          </>
                        ) : (
                          <>
                            {fitImageUploading ? (
                              <span className="text-[9px] uppercase text-gray-400">Wait...</span>
                            ) : (
                              <>
                                <Upload size={14} className="text-gray-400 mb-1" />
                                <span className="text-[8px] uppercase tracking-wider text-gray-500 font-medium">1st: Cut</span>
                              </>
                            )}
                          </>
                        )}
                      </button>
                      <span className="text-[9.5px] text-gray-500 font-medium mt-1">1st Image (Cut)</span>
                      <input type="file" ref={fitImageInputRef} onChange={handleNewFitImageUpload} accept="image/*" className="hidden" />
                    </div>

                    {/* 2nd Image: Fit Guide Photo */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => fitGuideImageInputRef.current?.click()}
                        className="w-20 h-20 bg-gray-50 border border-gray-200 border-dashed flex flex-col items-center justify-center hover:bg-gray-100 hover:border-gray-400 transition-colors relative overflow-hidden"
                      >
                        {newFitGuideImageUrl ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={newFitGuideImageUrl} alt="Fit Guide photo" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                              <Upload size={14} className="text-white" />
                            </div>
                          </>
                        ) : (
                          <>
                            {fitGuideImageUploading ? (
                              <span className="text-[9px] uppercase text-gray-400">Wait...</span>
                            ) : (
                              <>
                                <Upload size={14} className="text-gray-400 mb-1" />
                                <span className="text-[8px] uppercase tracking-wider text-gray-500 font-medium">2nd: Fit Guide</span>
                              </>
                            )}
                          </>
                        )}
                      </button>
                      <span className="text-[9.5px] text-gray-500 font-medium mt-1">2nd Image (Fit Guide)</span>
                      <input type="file" ref={fitGuideImageInputRef} onChange={handleNewFitGuideImageUpload} accept="image/*" className="hidden" />
                    </div>
                  </div>

                  {/* Text Inputs & Submit */}
                  <div className="flex-1 w-full flex flex-col gap-3">
                    <input
                      type="text"
                      value={newFitName}
                      onChange={(e) => setNewFitName(e.target.value)}
                      placeholder="Silhouette Name (e.g. Cuban Collar, Classic Point Collar)"
                      className="w-full border-b border-gray-300 bg-transparent py-2 text-sm text-gray-800 focus:outline-none focus:border-gray-800 transition-colors placeholder:text-gray-400 font-serif"
                    />
                    <SilhouettePriceInput value={newFitPrice} onChange={setNewFitPrice} />
                    <SilhouetteCategoryInput
                      value={newFitCategory}
                      onChange={setNewFitCategory}
                      categories={silhouetteCategories}
                      onAddCategory={addCategory}
                    />
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1 font-medium">
                        Description Paragraph (Craftsmanship, styling, and cut drape):
                      </span>
                      <textarea
                        rows={3}
                        value={newFitDesc}
                        onChange={(e) => setNewFitDesc(e.target.value)}
                        placeholder="Write description paragraph for this silhouette..."
                        className="w-full text-xs p-2 border border-gray-200 rounded font-serif placeholder:text-gray-400 focus:outline-none focus:border-gray-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={addFit}
                      className="bg-[#2C2B29] text-white py-2 px-6 text-[10px] uppercase tracking-widest hover:bg-black self-start rounded-sm cursor-pointer mt-1"
                    >
                      Add Silhouette
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic Fits List */}
              <div>
                <h3 className="text-[10px] font-medium tracking-widest text-gray-500 mb-4 uppercase">Selected Silhouettes ({fits.length})</h3>
                {fits.length === 0 ? (
                  <div className="text-center py-10 border border-gray-200 border-dashed text-gray-400 text-sm">
                    No silhouettes selected yet. Choose an available silhouette or create a new one above.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {fits.map((fitItem, idx) => (
                      <div key={idx} className="bg-white border border-gray-200 rounded-md p-5 flex flex-col gap-4 relative group shadow-xs">
                        <button
                          type="button"
                          onClick={() => removeFit(idx)}
                          className="absolute top-3 right-3 p-1.5 bg-red-50 text-red-500 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all hover:bg-red-100 cursor-pointer"
                          title="Delete this silhouette"
                        >
                          <Trash2 size={13} />
                        </button>

                        <div className="flex flex-col sm:flex-row items-start gap-4">
                          {/* 3 Thumbnails: Badge Icon, 1st Cut Image, 2nd Fit Guide Image */}
                          <div className="flex flex-wrap items-center gap-3 shrink-0">
                            {/* Badge Icon */}
                            <div className="flex flex-col items-center">
                              <div className="w-16 h-16 bg-gray-50 border border-gray-200 flex items-center justify-center rounded-sm p-1.5 relative">
                                {fitItem.iconUrl ? (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={fitItem.iconUrl} alt={fitItem.name} className="w-full h-full object-contain" />
                                    <button
                                      type="button"
                                      onClick={() => setFits(prev => prev.map((item, i) => i === idx ? { ...item, iconUrl: "" } : item))}
                                      className="absolute top-0.5 right-0.5 bg-black/60 text-white p-0.5 rounded-full hover:bg-black cursor-pointer"
                                      title="Remove badge icon"
                                      aria-label={`Remove badge for ${fitItem.name}`}
                                    >
                                      <X size={10} />
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-[9px] text-gray-400 uppercase text-center">No Icon</span>
                                )}
                              </div>
                              <label className="text-[9px] text-[#79A7D3] hover:underline cursor-pointer mt-1 font-medium">
                                {fitItem.iconUrl ? "Change Badge" : "+ Badge Icon"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  aria-label={`Upload badge for ${fitItem.name}`}
                                  onChange={(e) => handleUploadFitCardImage(idx, e, "iconUrl")}
                                  className="sr-only"
                                />
                              </label>
                            </div>

                            {/* 1st Image: Cut Photo */}
                            <div className="flex flex-col items-center">
                              <div className="w-16 h-16 bg-gray-50 border border-gray-200 flex items-center justify-center rounded-sm overflow-hidden relative">
                                {fitItem.image ? (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={fitItem.image} alt="1st: Cut" className="w-full h-full object-cover" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setFits(prev => prev.map((item, i) => i === idx ? { ...item, image: "" } : item));
                                      }}
                                      className="absolute top-0.5 right-0.5 bg-black/60 text-white p-0.5 rounded-full hover:bg-black text-[9px] cursor-pointer"
                                      title="Remove cut photo"
                                    >
                                      ✕
                                    </button>
                                  </>
                                ) : (
                                  <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 text-gray-400 p-1 text-center">
                                    <Upload size={12} className="mb-0.5" />
                                    <span className="text-[7.5px] uppercase tracking-wider">1st: Cut</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => handleUploadFitCardImage(idx, e)}
                                      className="hidden"
                                    />
                                  </label>
                                )}
                              </div>
                              <label className="text-[9px] text-[#79A7D3] hover:underline cursor-pointer mt-1 font-medium">
                                {fitItem.image ? "Change 1st" : "+ 1st Image"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleUploadFitCardImage(idx, e)}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {/* 2nd Image: Fit Guide Photo */}
                            <div className="flex flex-col items-center">
                              <div className="w-16 h-16 bg-gray-50 border border-gray-200 flex items-center justify-center rounded-sm overflow-hidden relative">
                                {fitItem.fitGuideImage ? (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={fitItem.fitGuideImage} alt="2nd: Fit Guide" className="w-full h-full object-cover" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setFits(prev => prev.map((item, i) => i === idx ? { ...item, fitGuideImage: "" } : item));
                                      }}
                                      className="absolute top-0.5 right-0.5 bg-black/60 text-white p-0.5 rounded-full hover:bg-black text-[9px] cursor-pointer"
                                      title="Remove fit guide photo"
                                    >
                                      ✕
                                    </button>
                                  </>
                                ) : (
                                  <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 text-gray-400 p-1 text-center">
                                    <Upload size={12} className="mb-0.5" />
                                    <span className="text-[7.5px] uppercase tracking-wider">2nd: Fit Guide</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => handleUploadFitCardFitGuideImage(idx, e)}
                                      className="hidden"
                                    />
                                  </label>
                                )}
                              </div>
                              <label className="text-[9px] text-[#79A7D3] hover:underline cursor-pointer mt-1 font-medium">
                                {fitItem.fitGuideImage ? "Change 2nd" : "+ 2nd Image"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleUploadFitCardFitGuideImage(idx, e)}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          </div>

                          {/* Editable Silhouette Name & Description Paragraph */}
                          <div className="flex-1 w-full space-y-2">
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-0.5">Silhouette Name</span>
                              <input
                                type="text"
                                value={fitItem.name}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFits(prev => prev.map((item, i) => i === idx ? { ...item, name: val } : item));
                                }}
                                className="font-serif text-gray-900 text-sm font-medium border-b border-gray-200 hover:border-gray-400 focus:border-gray-800 outline-none pb-0.5 w-full max-w-sm"
                                placeholder="Silhouette name"
                              />
                            </div>

                            <SilhouettePriceInput
                              value={fitItem.price ?? ""}
                              onChange={(value) => setFits(prev => prev.map((item, i) =>
                                i === idx ? { ...item, price: value === "" ? undefined : Number(value) } : item
                              ))}
                            />

                            {/* Description Paragraph Textarea */}
                            <div>
                              <span className="text-[10px] text-gray-500 uppercase tracking-wider block mb-1 font-medium">
                                Description Paragraph (Shown in customer side popup)
                              </span>
                              <textarea
                                rows={3}
                                placeholder="Describe the cut, collar styling, drape and craftsmanship details..."
                                value={fitItem.description || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setFits(prev => prev.map((item, i) => i === idx ? { ...item, description: val } : item));
                                }}
                                className="w-full text-xs p-2 border border-gray-200 rounded font-serif placeholder:text-gray-400 bg-gray-50/50 focus:bg-white focus:outline-none focus:border-gray-400 text-gray-800"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            <div className="px-8 pb-8 pt-4 bg-[#FBF9F6] sticky bottom-0 border-t border-gray-200 mt-auto">
              <div className="flex items-start justify-center gap-2 mb-6">
                <Info size={14} className="text-gray-500 mt-0.5 shrink-0" strokeWidth={1.5} />
                <p className="text-xs text-gray-600 text-center max-w-sm">This is exactly how fits will appear to your customers.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsSilhouetteModalOpen(false)}
                className="w-full bg-[#2C2B29] hover:bg-black text-white py-4 font-serif tracking-widest text-sm transition-colors rounded-sm shadow-md"
              >
                DONE
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Add Variant from Existing Product Modal */}
      <AddProductVariantModal
        isOpen={isAddFromProductModalOpen}
        onClose={() => setIsAddFromProductModalOpen(false)}
        currentProductId={product.id}
        currentProductName={name}
        currentProductImages={images}
        currentProductSlug={slug}
        existingVariantNames={colors.map((c) => c.name)}
        onAddVariant={handleAddVariantFromExisting}
      />

      {/* Floating Sticky Save Bar */}
      <StickySaveBar
        formId="edit-product-form"
        onSave={() => handleSave(true)}
        saving={loading || uploading}
        label="Save & Publish"
        subtext={isPublished ? "Active on store" : "Draft status"}
        secondaryAction={{
          label: "Save as Draft",
          onClick: () => handleSave(false),
        }}
      />

    </form>
  );
}
