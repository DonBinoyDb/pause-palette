"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  MessageCircle,
  Copy,
  Check,
  ShoppingBag,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  normalizeIndianPhone,
  ALLOWED_TRANSITIONS,
  ORDER_STATUS_CONFIG,
  OrderStatusType,
} from "@/lib/orderHelpers";

interface OrderItem {
  id: string;
  productCode?: string | null;
  productName: string;
  productImage: string | null;
  price: number;
  quantity: number;
  size: string | null;
  silhouette: string | null;
  color: string | null;
  curatedDetails?: any;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    pincode: string;
    country?: string;
  };
  orderNotes?: string | null;
  adminNotes?: string | null;
  totalAmount: number;
  status: OrderStatusType;
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  courierName?: string | null;
  trackingNumber?: string | null;
  items: OrderItem[];
  createdAt: string;
}

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [courierInput, setCourierInput] = useState("");
  const [trackingInput, setTrackingInput] = useState("");
  const [adminNotesInput, setAdminNotesInput] = useState("");
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [showAllStatuses, setShowAllStatuses] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/orders/${id}`);
      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/login?callbackUrl=/admin/orders/${id}`);
          return;
        }
        if (res.status === 403) {
          toast.error("Admin access required.");
          return;
        }
        const errJson = await res.json().catch(() => ({}));
        toast.error(errJson.error || "Order not found");
        router.push("/admin/orders");
        return;
      }

      const data = await res.json();
      setOrder(data.order);
      setCourierInput(data.order.courierName || "");
      setTrackingInput(data.order.trackingNumber || "");
      setAdminNotesInput(data.order.adminNotes || "");
    } catch (err) {
      console.error(err);
      toast.error("Could not load order details.");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleUpdateStatus = async (
    targetStatus: OrderStatusType,
    extraData?: { courierName?: string; trackingNumber?: string; markRefunded?: boolean }
  ) => {
    if (!order) return;

    if (targetStatus === "DISPATCHED") {
      const courier = (extraData?.courierName ?? courierInput).trim();
      const tracking = (extraData?.trackingNumber ?? trackingInput).trim();
      if (!courier || !tracking) {
        toast.error("Courier name and tracking number are required for dispatch.");
        return;
      }
    }

    try {
      setIsUpdating(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          courierName: courierInput.trim() || null,
          trackingNumber: trackingInput.trim() || null,
          adminNotes: adminNotesInput.trim() || null,
          markRefunded: extraData?.markRefunded,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update order status");
        return;
      }

      toast.success(`Order moved to ${ORDER_STATUS_CONFIG[targetStatus]?.label || targetStatus}`);
      setOrder(data.order);
    } catch (err) {
      console.error(err);
      toast.error("Network error updating order.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!order) return;
    try {
      setIsUpdating(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminNotes: adminNotesInput.trim() || null,
          courierName: courierInput.trim() || null,
          trackingNumber: trackingInput.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save notes");
        return;
      }

      toast.success("Order details saved");
      setOrder(data.order);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save notes.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdatePaymentStatus = async (newPaymentStatus: "PENDING" | "PAID" | "REFUNDED") => {
    if (!order) return;
    try {
      setIsUpdating(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus: newPaymentStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update payment status");
        return;
      }

      toast.success(`Payment updated to ${newPaymentStatus}`);
      setOrder(data.order);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update payment.");
    } finally {
      setIsUpdating(false);
    }
  };

  const copyOrderNumber = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedNumber(true);
    toast.success("Order number copied!");
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  const getWhatsAppLink = (ord: Order) => {
    const phone = normalizeIndianPhone(ord.customerPhone);
    const message = encodeURIComponent(
      `Hello ${ord.customerName}, regarding your Pause Palette order #${ord.orderNumber}:`
    );
    return `https://wa.me/${phone}?text=${message}`;
  };

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto min-h-screen flex items-center justify-center text-gray-500 gap-2 text-sm font-serif">
        <RefreshCw className="animate-spin" size={18} /> Loading order details...
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const statusConf = ORDER_STATUS_CONFIG[order.status] || {
    label: order.status,
    badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
    dotClass: "bg-gray-400",
  };

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto min-h-screen text-[#2C2B29]">
      {/* Top Bar */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-200">
        <div className="flex items-start sm:items-center gap-4">
          <Link
            href="/admin/orders"
            className="w-10 h-10 bg-white border border-gray-200 rounded-xs flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors shrink-0"
            title="Back to Orders"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                {order.orderNumber}
              </h1>
              <button
                type="button"
                onClick={() => copyOrderNumber(order.orderNumber)}
                className="text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                title="Copy Order #"
              >
                {copiedNumber ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
              </button>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${statusConf.badgeClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotClass}`} />
                {statusConf.label}
              </span>
            </div>
            <p className="text-xs text-gray-500 font-mono mt-1">
              Placed on {new Date(order.createdAt).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={getWhatsAppLink(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-serif tracking-wider uppercase text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2.5 rounded-xs transition-colors"
          >
            <MessageCircle size={14} /> WhatsApp Chat
          </a>
          <button
            type="button"
            onClick={fetchOrder}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-serif tracking-wider uppercase border border-gray-200 bg-white hover:bg-gray-50 rounded-xs transition-colors cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* Main 2-Column Page Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): Items, Notes, Status Workflow */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Notes from Customer */}
          {order.orderNotes && (
            <div className="border border-amber-200 bg-amber-50/60 p-4 rounded-xs text-xs">
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-800 block mb-1 font-semibold">
                Customer Note / Instructions:
              </span>
              <p className="text-amber-900 italic font-serif">&ldquo;{order.orderNotes}&rdquo;</p>
            </div>
          )}

          {/* Ordered Items Breakdown */}
          <div className="border border-gray-200 rounded-xs overflow-hidden bg-white shadow-2xs">
            <div className="bg-[#FAF8F5] px-5 py-3 border-b border-gray-200 flex justify-between items-center">
              <span className="text-[11px] font-mono uppercase tracking-wider text-gray-600 font-medium">
                Order Items ({order.items.length})
              </span>
              <span className="text-sm font-serif font-medium text-gray-900">
                Total: ₹{order.totalAmount.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="divide-y divide-gray-100">
              {order.items.map((item) => (
                <div key={item.id} className="p-5 flex gap-4 items-center">
                  <div className="w-16 h-20 sm:w-20 sm:h-24 bg-gray-100 rounded-xs border border-gray-200 shrink-0 overflow-hidden">
                    {item.productImage ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <ShoppingBag size={20} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-garamond text-base sm:text-lg font-medium text-gray-900 truncate">
                      {item.productName}
                    </p>
                    <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                      {item.productCode && <p className="font-mono">Product code: {item.productCode}</p>}
                      {item.size && (
                        <p>
                          Size: <span className="font-medium text-gray-800">{item.size}</span>
                        </p>
                      )}
                      {item.silhouette && (
                        <p>
                          Fit: <span className="font-medium text-gray-800">{item.silhouette}</span>
                        </p>
                      )}
                      {item.color && (
                        <p>
                          Color: <span className="font-medium text-gray-800">{item.color}</span>
                        </p>
                      )}
                      {item.curatedDetails?.colorName && (
                        <p className="flex items-center gap-1.5">
                          Linen Swatch:
                          {item.curatedDetails.colorImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.curatedDetails.colorImage}
                              alt=""
                              className="w-3.5 h-3.5 rounded-full object-cover border border-gray-300 inline-block"
                            />
                          ) : item.curatedDetails.colorHex ? (
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-gray-300 inline-block"
                              style={{ backgroundColor: item.curatedDetails.colorHex }}
                            />
                          ) : null}
                          <span className="font-medium text-gray-800">{item.curatedDetails.colorName}</span>
                        </p>
                      )}
                      {item.curatedDetails?.theme && (
                        <p className="italic text-[#4A7DAF]">
                          Theme: &ldquo;{item.curatedDetails.theme}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                    <p className="font-serif font-medium text-base text-gray-900 mt-0.5">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Status Action Workflow */}
          <div className="border border-gray-200 rounded-xs p-5 bg-[#FAF8F5]/30 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono uppercase tracking-widest text-gray-500 block">
                Status Transition Workflow
              </span>
              <button
                type="button"
                onClick={() => setShowAllStatuses((prev) => !prev)}
                className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-xs transition-colors cursor-pointer"
              >
                {showAllStatuses ? "Show Recommended Only" : "+ More Statuses"}
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {(showAllStatuses
                ? (Object.keys(ORDER_STATUS_CONFIG) as OrderStatusType[]).filter(
                    (s) => s !== order.status
                  )
                : ALLOWED_TRANSITIONS[order.status] || []
              ).map((target) => {
                const isCancel = target === "CANCELLED";
                const isRecommended = (ALLOWED_TRANSITIONS[order.status] || []).includes(target);
                return (
                  <button
                    key={target}
                    type="button"
                    disabled={isUpdating}
                    onClick={() => {
                      if (isCancel) {
                        const isPaid = order.paymentStatus === "PAID";
                        if (isPaid) {
                          const refund = confirm(
                            "This order is PAID. Do you want to mark the payment as REFUNDED along with cancellation?"
                          );
                          handleUpdateStatus(target, { markRefunded: refund });
                          return;
                        }
                        if (confirm("Are you sure you want to cancel this order?")) {
                          handleUpdateStatus(target);
                        }
                        return;
                      }
                      handleUpdateStatus(target);
                    }}
                    className={`px-4 py-2 text-xs font-serif tracking-widest uppercase transition-all shadow-2xs rounded-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                      isCancel
                        ? "border border-rose-300 text-rose-700 bg-white hover:bg-rose-50"
                        : isRecommended
                        ? "border border-gray-900 bg-gray-900 text-white hover:bg-black font-medium"
                        : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {isUpdating && <RefreshCw size={12} className="animate-spin" />}
                    <span>Move to {ORDER_STATUS_CONFIG[target]?.label || target}</span>
                  </button>
                );
              })}

              {!showAllStatuses && (ALLOWED_TRANSITIONS[order.status] || []).length === 0 && (
                <p className="text-xs text-gray-400 italic">
                  This order is in a terminal state ({order.status}). Click &ldquo;+ More Statuses&rdquo; above if you need to change it.
                </p>
              )}
            </div>

            {/* Dispatch / Shipping Fields */}
            <div className="pt-3 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-mono text-gray-500 uppercase block mb-1">
                  Courier / Delivery Partner
                </label>
                <input
                  type="text"
                  placeholder="e.g. BlueDart, Delhivery, DTDC"
                  value={courierInput}
                  onChange={(e) => setCourierInput(e.target.value)}
                  className="w-full text-xs p-2.5 border border-gray-200 rounded-xs bg-white focus:outline-none focus:border-[#79A7D3]"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-500 uppercase block mb-1">
                  Tracking Number / AWB
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1234567890"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  className="w-full text-xs p-2.5 border border-gray-200 rounded-xs bg-white focus:outline-none focus:border-[#79A7D3]"
                />
              </div>
            </div>
          </div>

          {/* Internal Admin Notes */}
          <div className="border border-gray-200 rounded-xs p-5 bg-white space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-widest text-gray-500">
                Internal Admin Notes (Private)
              </span>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={isUpdating}
                className="px-3.5 py-1.5 text-xs font-serif tracking-widest uppercase bg-gray-900 text-white hover:bg-black rounded-xs transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
              >
                Save Notes &amp; Tracking
              </button>
            </div>
            <textarea
              rows={3}
              placeholder="Record customer preferences, dispatch timeline, or special fabric tailoring notes..."
              value={adminNotesInput}
              onChange={(e) => setAdminNotesInput(e.target.value)}
              className="w-full text-xs p-3 border border-gray-200 rounded-xs focus:outline-none focus:border-[#79A7D3] bg-[#FAF8F5]/40 leading-relaxed"
            />
          </div>
        </div>

        {/* Right Column (1/3): Customer, Address, Payment */}
        <div className="space-y-6">
          <div className="border border-gray-200 rounded-xs p-5 bg-[#FAF8F5]/40">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500 block mb-2.5">
              Customer Details
            </span>
            <p className="font-medium text-base text-gray-900">{order.customerName}</p>
            <p className="text-xs text-gray-600 mt-1">{order.customerEmail}</p>
            <p className="text-xs font-mono text-gray-700 mt-1">{order.customerPhone}</p>
          </div>

          <div className="border border-gray-200 rounded-xs p-5 bg-[#FAF8F5]/40">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500 block mb-2.5">
              Shipping Address
            </span>
            <p className="text-xs text-gray-800 leading-relaxed">
              {order.shippingAddress.addressLine1}
              {order.shippingAddress.addressLine2 && (
                <>, {order.shippingAddress.addressLine2}</>
              )}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
              <span className="font-mono font-medium">{order.shippingAddress.pincode}</span>
              <br />
              {order.shippingAddress.country || "India"}
            </p>
          </div>

          <div className="border border-gray-200 rounded-xs p-5 bg-[#FAF8F5]/30">
            <span className="text-[11px] font-mono uppercase tracking-widest text-gray-500 block mb-3">
              Payment Status Verification
            </span>
            <div className="flex gap-2">
              {(["PENDING", "PAID", "REFUNDED"] as const).map((ps) => {
                const isCurrent = order.paymentStatus === ps;
                return (
                  <button
                    key={ps}
                    type="button"
                    disabled={isUpdating || isCurrent}
                    onClick={() => handleUpdatePaymentStatus(ps)}
                    className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider rounded-xs border transition-colors ${
                      isCurrent
                        ? "bg-gray-800 text-white border-gray-800 font-bold"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 cursor-pointer"
                    }`}
                  >
                    {ps}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

