'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LayoutGroup, motion } from 'framer-motion';
import { MotionModal, springBouncy, springSmooth } from '@/components/ui/Motion';
import { X } from 'lucide-react';

interface Transaction {
  id: string;
  type: string;
  quantity: number;
  notes?: string | null;
  createdAt: string;
}

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  minStock: number;
  expiryDate?: string | null;
  supplier?: string | null;
  unitCost: number;
  lotNumber?: string | null;
  transactions: Transaction[];
}

interface Props {
  initialItems: InventoryItem[];
}

export default function InventoryClient({ initialItems }: Props) {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'low_stock' | 'expiring' | 'expired'>('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  // Form states for Add Item
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'reagent',
    unit: 'kit (100 tests)',
    quantity: 1,
    minStock: 1,
    expiryDate: '',
    supplier: '',
    unitCost: 0,
    lotNumber: '',
  });

  // Form state for Adjust Stock
  const [adjustForm, setAdjustForm] = useState({
    type: 'purchase',
    quantity: 1,
    notes: '',
  });

  const now = new Date();
  const in30Days = new Date();
  in30Days.setDate(in30Days.getDate() + 30);

  // Statistics
  const totalItemsCount = items.length;
  const lowStockCount = items.filter((i) => i.quantity <= i.minStock).length;
  const expiringCount = items.filter((i) => {
    if (!i.expiryDate) return false;
    const exp = new Date(i.expiryDate);
    return exp > now && exp <= in30Days;
  }).length;
  const expiredCount = items.filter((i) => {
    if (!i.expiryDate) return false;
    return new Date(i.expiryDate) <= now;
  }).length;
  const totalValuation = items.reduce((acc, i) => acc + i.quantity * i.unitCost, 0);

  // Filtered items
  const filteredItems = items.filter((item) => {
    // Search filter
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.supplier && item.supplier.toLowerCase().includes(search.toLowerCase())) ||
      (item.lotNumber && item.lotNumber.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    // Category filter
    if (selectedCategory !== 'all' && item.category !== selectedCategory) {
      return false;
    }

    // Status filter
    if (statusFilter === 'low_stock') {
      return item.quantity <= item.minStock;
    }
    if (statusFilter === 'expiring') {
      if (!item.expiryDate) return false;
      const exp = new Date(item.expiryDate);
      return exp > now && exp <= in30Days;
    }
    if (statusFilter === 'expired') {
      if (!item.expiryDate) return false;
      return new Date(item.expiryDate) <= now;
    }

    return true;
  });

  // Handle Add Item
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem),
      });
      if (res.ok) {
        const created = await res.json();
        setItems([created, ...items]);
        setShowAddModal(false);
        setNewItem({
          name: '',
          category: 'reagent',
          unit: 'kit (100 tests)',
          quantity: 1,
          minStock: 1,
          expiryDate: '',
          supplier: '',
          unitCost: 0,
          lotNumber: '',
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Stock Adjustment
  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      const res = await fetch('/api/inventory/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedItem.id,
          type: adjustForm.type,
          quantity: parseFloat(adjustForm.quantity.toString()),
          notes: adjustForm.notes,
        }),
      });

      if (res.ok) {
        const { item: updatedItem, transaction } = await res.json();
        setItems(
          items.map((i) =>
            i.id === updatedItem.id
              ? {
                  ...updatedItem,
                  transactions: [transaction, ...(i.transactions || [])],
                }
              : i
          )
        );
        setShowAdjustModal(false);
        setAdjustForm({ type: 'purchase', quantity: 1, notes: '' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getExpiryStatus = (dateStr?: string | null) => {
    if (!dateStr) return { label: 'No Expiry', color: 'bg-slate-100 text-slate-700' };
    const date = new Date(dateStr);
    if (date <= now) {
      return { label: 'Expired', color: 'bg-red-100 text-red-700 border border-red-300' };
    }
    if (date <= in30Days) {
      return { label: 'Expiring Soon', color: 'bg-amber-100 text-amber-800 border border-amber-300' };
    }
    return {
      label: new Date(dateStr).toLocaleDateString('en-GB'),
      color: 'bg-emerald-50 text-emerald-700',
    };
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Inventory & Reagents Management</h1>
              <p className="text-xs sm:text-sm text-slate-500">إدارة المستودع والمحاليل والمستهلكات المعملية</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.95 }}
            transition={springBouncy}
            onClick={() => setShowAddModal(true)}
            className="w-full md:w-auto min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium text-sm shadow transition-colors whitespace-nowrap cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Add Reagent / Consumable
          </motion.button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        <motion.div
          whileHover={{ y: -2, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={springBouncy}
          onClick={() => {
            setSelectedCategory('all');
            setStatusFilter('all');
          }}
          className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-teal-400 transition-colors"
        >
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Items (الأصناف)</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{totalItemsCount}</div>
          <div className="text-xs text-slate-400 mt-1">Reagents & Supplies</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={springBouncy}
          onClick={() => setStatusFilter(statusFilter === 'low_stock' ? 'all' : 'low_stock')}
          className={`cursor-pointer p-4 rounded-xl border shadow-sm transition-colors ${
            statusFilter === 'low_stock'
              ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="text-xs font-semibold text-amber-700 uppercase">Low Stock (نواقص)</div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{lowStockCount}</div>
          <div className="text-xs text-amber-600/80 mt-1">Below minimum threshold</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={springBouncy}
          onClick={() => setStatusFilter(statusFilter === 'expiring' ? 'all' : 'expiring')}
          className={`cursor-pointer p-4 rounded-xl border shadow-sm transition-colors ${
            statusFilter === 'expiring'
              ? 'bg-orange-50 border-orange-400 ring-2 ring-orange-300'
              : 'bg-white border-slate-200 hover:border-orange-300'
          }`}
        >
          <div className="text-xs font-semibold text-orange-700 uppercase">Expiring &lt;30d (قرب انتهاء)</div>
          <div className="mt-2 text-2xl font-bold text-orange-600">{expiringCount}</div>
          <div className="text-xs text-orange-600/80 mt-1">Requires rotation/usage</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={springBouncy}
          onClick={() => setStatusFilter(statusFilter === 'expired' ? 'all' : 'expired')}
          className={`cursor-pointer p-4 rounded-xl border shadow-sm transition-colors ${
            statusFilter === 'expired'
              ? 'bg-red-50 border-red-400 ring-2 ring-red-300'
              : 'bg-white border-slate-200 hover:border-red-300'
          }`}
        >
          <div className="text-xs font-semibold text-red-700 uppercase">Expired (منتهي الصلاحية)</div>
          <div className="mt-2 text-2xl font-bold text-red-600">{expiredCount}</div>
          <div className="text-xs text-red-600/80 mt-1">Must be discarded</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2, scale: 1.01 }}
          transition={springSmooth}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"
        >
          <div className="text-xs font-semibold text-teal-700 uppercase">Inventory Value (القيمة)</div>
          <div className="mt-2 text-2xl font-bold text-teal-700">
            {totalValuation.toLocaleString()} <span className="text-sm font-normal">EGP</span>
          </div>
          <div className="text-xs text-slate-400 mt-1">Current on-shelf valuation</div>
        </motion.div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Tabs */}
          <LayoutGroup id="inventory-category-tabs">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full pb-0.5">
              {[
                { id: 'all', label: 'All Items' },
                { id: 'reagent', label: 'Reagents (محاليل)' },
                { id: 'control', label: 'Controls & Calibrators (كنترول)' },
                { id: 'consumable', label: 'Consumables (مستهلكات وتيوبات)' },
              ].map((tab) => {
                const active = selectedCategory === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    transition={springBouncy}
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`relative min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-white keep-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="inventory-category-pill"
                        transition={springBouncy}
                        className="absolute inset-0 rounded-lg brand-blue-pill shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>

          {/* Search Box */}
          <div className="relative w-full lg:w-80 shrink-0">
            <input
              type="text"
              placeholder="Search by name, lot #, supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <svg
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {statusFilter !== 'all' && (
          <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 p-2.5 rounded-lg text-slate-700">
            <span>Filtering by status: <strong>{statusFilter.replace('_', ' ').toUpperCase()}</strong></span>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="min-h-[34px] px-2.5 py-1 rounded bg-white border border-slate-200 text-teal-600 hover:bg-slate-100 font-semibold ml-auto whitespace-nowrap cursor-pointer"
            >
              Clear Filter
            </button>
          </div>
        )}
      </div>

      {/* Main Table (Desktop xl+) & Cards (< xl) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Mobile & Tablet Reagent Cards (< xl) */}
        <div className="xl:hidden p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/40">
          {filteredItems.length === 0 ? (
            <div className="col-span-full py-8 text-center text-slate-400 text-sm">
              No inventory items match your search/filter criteria.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isLow = item.quantity <= item.minStock;
              const expiryInfo = getExpiryStatus(item.expiryDate);
              return (
                <div key={item.id} className="rounded-2xl p-4 bg-white border border-slate-200/90 flex flex-col justify-between gap-3 shadow-2xs">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 text-sm break-words">{item.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {item.supplier || 'Standard Supplier'} • {item.unit}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold capitalize bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap shrink-0">
                        {item.category}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className={`font-bold whitespace-nowrap ${isLow ? 'text-red-600' : 'text-slate-900'}`}>
                        الرصيد: {item.quantity} / min {item.minStock}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap ${expiryInfo.color}`}>
                        {expiryInfo.label}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setShowAdjustModal(true);
                      }}
                      className="min-h-[44px] px-2 bg-teal-50 text-teal-700 border border-teal-200 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      تعديل الرصيد (Adjust)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setShowHistoryModal(true);
                      }}
                      className="min-h-[44px] px-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      السجل (Logs)
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden xl:block overflow-x-auto">
          <table className="w-full min-w-[840px] text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Item Details (الصنف)</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Lot Number</th>
                <th className="px-4 py-3 text-center">Stock Level (الرصيد)</th>
                <th className="px-4 py-3">Expiry Date (الصلاحية)</th>
                <th className="px-4 py-3">Unit Cost</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No inventory items match your search/filter criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLow = item.quantity <= item.minStock;
                  const expiryInfo = getExpiryStatus(item.expiryDate);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition">
                      {/* Name & Supplier */}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>{item.supplier || 'Standard Supplier'}</span>
                          <span>•</span>
                          <span>{item.unit}</span>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${
                            item.category === 'reagent'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : item.category === 'control'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>

                      {/* Lot # */}
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {item.lotNumber || '—'}
                      </td>

                      {/* Stock Level with indicator */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-center">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-base font-bold ${
                                isLow ? 'text-red-600' : 'text-slate-900'
                              }`}
                            >
                              {item.quantity}
                            </span>
                            <span className="text-xs text-slate-400">/ min {item.minStock}</span>
                          </div>
                          {/* Mini Progress Bar */}
                          <div className="w-24 bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isLow ? 'bg-red-500' : 'bg-teal-500'
                              }`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  item.minStock > 0 ? (item.quantity / (item.minStock * 2)) * 100 : 100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Expiry */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-1 rounded text-xs font-medium ${expiryInfo.color}`}
                        >
                          {expiryInfo.label}
                        </span>
                      </td>

                      {/* Cost */}
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {item.unitCost > 0 ? `${item.unitCost} EGP` : '—'}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.94 }}
                            transition={springBouncy}
                            onClick={() => {
                              setSelectedItem(item);
                              setShowAdjustModal(true);
                            }}
                            className="min-h-[34px] px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            title="Stock In / Out"
                          >
                            Adjust
                          </motion.button>
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.94 }}
                            transition={springBouncy}
                            onClick={() => {
                              setSelectedItem(item);
                              setShowHistoryModal(true);
                            }}
                            className="min-h-[34px] px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                            title="View Logs"
                          >
                            Logs
                          </motion.button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add New Item */}
      <MotionModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        className="glass-popover-solid rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200"
      >
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-2">
              <h3 className="font-bold text-base keep-white text-white truncate">Add New Reagent or Consumable</h3>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setShowAddModal(false)}
                className="w-10 h-10 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </motion.button>
            </div>
            <form onSubmit={handleAddItem} className="p-4 sm:p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Item Name (اسم المحلول أو الصنف) *
                </label>
                <input
                  type="text"
                  required
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  placeholder="e.g. Cobas c pack Glucose HK or EDTA Tubes"
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category (التصنيف) *
                  </label>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="reagent">Reagent (محلول فحص)</option>
                    <option value="control">Quality Control (كنترول)</option>
                    <option value="consumable">Consumable (مستهلكات)</option>
                    <option value="standard">Calibrator / Standard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Packaging Unit (الوحدة) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    placeholder="e.g. kit (500 tests), box, 20L"
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Quantity (الكمية الأولية)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Min Alert Threshold (حد النواقص)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newItem.minStock}
                    onChange={(e) => setNewItem({ ...newItem, minStock: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lot / Batch Number (رقم التشغيلة)
                  </label>
                  <input
                    type="text"
                    value={newItem.lotNumber}
                    onChange={(e) => setNewItem({ ...newItem, lotNumber: e.target.value })}
                    placeholder="e.g. LOT-883912"
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expiry Date (تاريخ الانتهاء)
                  </label>
                  <input
                    type="date"
                    value={newItem.expiryDate}
                    onChange={(e) => setNewItem({ ...newItem, expiryDate: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supplier / Manufacturer (المورد)
                  </label>
                  <input
                    type="text"
                    value={newItem.supplier}
                    onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })}
                    placeholder="Roche, Sysmex, BD..."
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit Cost (سعر الشراء EGP)
                  </label>
                  <input
                    type="number"
                    value={newItem.unitCost}
                    onChange={(e) => setNewItem({ ...newItem, unitCost: parseFloat(e.target.value) || 0 })}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t border-slate-100">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  className="min-h-[44px] sm:min-h-[38px] px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium shadow transition-colors whitespace-nowrap cursor-pointer"
                >
                  Save Item
                </motion.button>
              </div>
            </form>
      </MotionModal>

      {/* Modal: Adjust Stock / Transaction */}
      <MotionModal
        isOpen={Boolean(showAdjustModal && selectedItem)}
        onClose={() => setShowAdjustModal(false)}
        className="glass-popover-solid rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200"
      >
        {selectedItem && (
          <>
            <div className="p-4 bg-teal-700 text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-base keep-white text-white truncate">Adjust Stock: {selectedItem.name}</h3>
                <p className="text-xs text-teal-100">Current Stock: {selectedItem.quantity} {selectedItem.unit}</p>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setShowAdjustModal(false)}
                className="w-10 h-10 rounded-full hover:bg-white/10 text-teal-100 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </motion.button>
            </div>
            <form onSubmit={handleAdjustStock} className="p-4 sm:p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Transaction Type (نوع الحركة)
                </label>
                <select
                  value={adjustForm.type}
                  onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                >
                  <option value="purchase">Stock In / Purchase (إضافة رصيد شحنة جديدة)</option>
                  <option value="consume">Daily Lab Consumption (صرف استهلاك معملي)</option>
                  <option value="expire">Discard / Expired (إعدام تالف أو منتهي)</option>
                  <option value="adjust">Direct Inventory Correction (جرد وتعديل مباشر)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quantity ({selectedItem.unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  min="0.1"
                  value={adjustForm.quantity}
                  onChange={(e) =>
                    setAdjustForm({ ...adjustForm, quantity: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes / Reason (ملاحظات)
                </label>
                <input
                  type="text"
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  placeholder="e.g. Routine daily consumption or Invoice #1234"
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t border-slate-100">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  onClick={() => setShowAdjustModal(false)}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  className="min-h-[44px] sm:min-h-[38px] px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium shadow transition-colors whitespace-nowrap cursor-pointer"
                >
                  Confirm Adjustment
                </motion.button>
              </div>
            </form>
          </>
        )}
      </MotionModal>

      {/* Modal: View Transaction Logs */}
      <MotionModal
        isOpen={Boolean(showHistoryModal && selectedItem)}
        onClose={() => setShowHistoryModal(false)}
        className="glass-popover-solid rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 flex flex-col"
      >
        {selectedItem && (
          <>
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="font-bold text-base keep-white text-white truncate">Transaction Log: {selectedItem.name}</h3>
                <p className="text-xs text-slate-400">History of stock receipts and consumptions</p>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setShowHistoryModal(false)}
                className="w-10 h-10 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.2} />
              </motion.button>
            </div>
            <div className="p-4 sm:p-6 flex-1 min-h-0 max-h-[55dvh] overflow-y-auto">
              {(!selectedItem.transactions || selectedItem.transactions.length === 0) ? (
                <p className="text-center text-slate-400 text-sm py-6">No transactions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {selectedItem.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold uppercase px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0 ${
                              tx.type === 'purchase'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tx.type === 'consume'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {tx.type}
                          </span>
                          <span className="font-medium text-slate-700">
                            {tx.quantity} {selectedItem.unit}
                          </span>
                        </div>
                        {tx.notes && <div className="text-slate-500 mt-1 break-words">{tx.notes}</div>}
                      </div>
                      <div className="text-slate-400 font-mono whitespace-nowrap shrink-0">
                        {new Date(tx.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 text-right shrink-0">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={springBouncy}
                onClick={() => setShowHistoryModal(false)}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                Close
              </motion.button>
            </div>
          </>
        )}
      </MotionModal>
    </div>
  );
}
