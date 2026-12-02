"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Search,
  RefreshCw,
  X,
  MessageCircle,
  Copy,
  Check,
  Truck,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Eye,
  ExternalLink,
  DollarSign,
  PackageCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { ORDER_STATUS_CONFIG, OrderStatusType } from "@/lib/orderHelpers";

interface OrderItem {
  id: string;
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

const STATUS_TABS = [
  { id: "ALL", label: "All Orders" },
  { id: "PENDING", label: "Pending" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "IN_MAKING", label: "In Making" },
  { id: "DISPATCHED", label: "Dispatched" },
  { id: "DELIVERED", label: "Delivered" },
  { id: "CANCELLED", label: "Cancelled" },
];

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [kpis, setKpis] = useState({
    totalOrders: 0,
    pendingAction: 0,
    inMaking: 0,
    totalRevenue: 0,
  });

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        status: activeStatus,
        search: searchQuery,
        page: page.toString(),
        limit: "12",
      });

      const res = await fetch(`/api/admin/orders?${query.toString()}`);
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login?callbackUrl=/admin/orders");
          return;
        }
        if (res.status === 403) {
          toast.error("Admin access required.");
          return;
        }
        const errJson = await res.json().catch(() => ({}));
        toast.error(errJson.error || "Failed to load orders");
        return;
      }

      const data = await res.json();
      setOrders(data.orders || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.totalCount || 0);
      if (data.kpis) {
        setKpis(data.kpis);
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [activeStatus, searchQuery, page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div className="p-4 sm:p-8 max-w-[1600px] mx-auto min-h-screen text-[#2C2B29]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#79A7D3] font-semibold">
              Store Management
            </span>
          </div>
          <h1 className="font-garamond text-3xl sm:text-4xl text-[#2C2B29] tracking-tight">
            Customer Orders
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review incoming orders, process shipments, and manage customer fulfillment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchOrders()}
          disabled={loading}
          className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 text-xs font-serif tracking-widest uppercase border border-gray-300 bg-white hover:bg-gray-50 transition-colors shadow-2xs rounded-xs"
        >
          <RefreshCw size={13} className={loading ? "animate-spin text-[#79A7D3]" : "text-gray-500"} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8">
        <div className="bg-white border border-gray-200/80 p-5 rounded-xs shadow-2xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-[11px] uppercase tracking-widest font-mono text-gray-500">Total Orders</span>
            <ClipboardList size={18} className="text-[#79A7D3]" />
          </div>
          <p className="font-garamond text-2xl sm:text-3xl text-gray-900 font-normal">
            {kpis.totalOrders}
          </p>
          <p className="text-[11px] text-gray-400 mt-1">Lifetime customer purchases</p>
        </div>

        <div className="bg-white border border-amber-200/70 p-5 rounded-xs shadow-2xs">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-[11px] uppercase tracking-widest font-mono font-medium">Pending Action</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <p className="font-garamond text-2xl sm:text-3xl text-amber-900 font-normal">
            {kpis.pendingAction}
          </p>
          <p className="text-[11px] text-amber-700/80 mt-1">Needs confirmation & payment verification</p>
        </div>

        <div className="bg-white border border-purple-200/70 p-5 rounded-xs shadow-2xs">
          <div className="flex items-center justify-between text-purple-600 mb-2">
            <span className="text-[11px] uppercase tracking-widest font-mono font-medium">In Making</span>
            <PackageCheck size={18} className="text-purple-500" />
          </div>
          <p className="font-garamond text-2xl sm:text-3xl text-purple-900 font-normal">
            {kpis.inMaking}
          </p>
          <p className="text-[11px] text-purple-700/80 mt-1">Artisan workshop production</p>
        </div>

        <div className="bg-white border border-emerald-200/70 p-5 rounded-xs shadow-2xs">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-[11px] uppercase tracking-widest font-mono font-medium">Paid Revenue</span>
            <DollarSign size={18} className="text-emerald-500" />
          </div>
          <p className="font-garamond text-2xl sm:text-3xl text-emerald-900 font-normal">
            ₹{kpis.totalRevenue.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-emerald-700/80 mt-1">Excludes cancelled orders</p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white border border-gray-200 rounded-xs mb-6 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center border-b border-gray-100">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveStatus(tab.id);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-serif tracking-wider uppercase rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#2C2B29] text-white font-medium shadow-2xs"
                      : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[280px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by order #, name, phone..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xs bg-[#FAF8F5]/60 focus:bg-white focus:outline-none focus:border-[#79A7D3] transition-colors"
            />
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-gray-200 text-[11px] font-mono uppercase tracking-wider text-gray-500">
                <th className="py-3 px-4 font-medium">Order #</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Items</th>
                <th className="py-3 px-4 font-medium">Total</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loading && orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-400 font-serif">
                    <RefreshCw size={22} className="animate-spin text-[#79A7D3] mx-auto mb-2" />
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-400 font-serif">
                    No orders found matching your criteria.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const statusConf = ORDER_STATUS_CONFIG[order.status] || {
                    label: order.status,
                    badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
                    dotClass: "bg-gray-400",
                  };

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-[#FAF8F5]/50 transition-colors group cursor-pointer"
                      onClick={() => router.push(`/admin/orders/${order.id}`)}
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-gray-900 whitespace-nowrap">
                        <span className="text-[#2C2B29] group-hover:text-[#79A7D3] transition-colors">
                          {order.orderNumber}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap font-mono text-[11px]">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-900">{order.customerName}</div>
                        <div className="text-[11px] text-gray-400 font-mono">{order.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 whitespace-nowrap">
                        <span className="font-medium">{order.items.length}</span> piece{order.items.length > 1 ? "s" : ""}
                        <span className="text-gray-400 text-[11px] ml-1.5 truncate max-w-[150px] inline-block align-bottom">
                          ({order.items[0]?.productName || "Piece"}
                          {order.items.length > 1 ? ` +${order.items.length - 1}` : ""})
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-serif font-medium text-gray-900 whitespace-nowrap">
                        ₹{order.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-medium border ${
                            order.paymentStatus === "PAID"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : order.paymentStatus === "REFUNDED"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${statusConf.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotClass}`} />
                          {statusConf.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="px-2.5 py-1 text-[11px] font-serif tracking-wider uppercase text-gray-600 border border-gray-200 bg-white hover:bg-gray-50 rounded-xs transition-colors shadow-2xs inline-flex items-center gap-1"
                        >
                          <Eye size={12} /> View
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 bg-[#FAF8F5]/30">
          <div>
            Showing <span className="font-medium text-gray-800">{orders.length}</span> of{" "}
            <span className="font-medium text-gray-800">{totalCount}</span> total orders
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 border border-gray-200 rounded-xs bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous Page"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="font-mono text-[11px] px-2">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 border border-gray-200 rounded-xs bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next Page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
