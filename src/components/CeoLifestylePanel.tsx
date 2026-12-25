import React, { useMemo, useState } from 'react';
import { CheckCircle2, Crown, Gem, Home, Plane, Search, ShieldCheck, Wallet } from 'lucide-react';
import { CeoPersonalAssetSpec, CompanyState, DeviceMode } from '../types/game';
import { CEO_PERSONAL_ASSETS_100 } from '../data/corporateUpgrades';
import { formatCompactIDR, formatIDR } from '../utils/formatters';

interface CeoLifestylePanelProps {
  state: CompanyState;
  deviceMode: DeviceMode;
  onBuyPersonalAsset: (assetId: string) => void;
}

type CategoryFilter = 'all' | CeoPersonalAssetSpec['category'];
type OwnershipFilter = 'all' | 'unowned' | 'owned';

const CATEGORY_ORDER: CategoryFilter[] = [
  'all',
  'Properti',
  'Kendaraan',
  'Maritim & Udara',
  'Koleksi',
  'Gaya Hidup',
];

function getCategoryIcon(cat: CeoPersonalAssetSpec['category']) {
  switch (cat) {
    case 'Properti':
      return Home;
    case 'Maritim & Udara':
      return Plane;
    case 'Koleksi':
      return Gem;
    case 'Gaya Hidup':
      return Crown;
    default:
      return ShieldCheck;
  }
}

export const CeoLifestylePanel: React.FC<CeoLifestylePanelProps> = ({
  state,
  deviceMode,
  onBuyPersonalAsset,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const personalCash = state.ceoPersonalCash ?? 25_000_000;
  const ownedIds = state.ceoOwnedAssets ?? [];

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: CEO_PERSONAL_ASSETS_100.length,
      Properti: 0,
      Kendaraan: 0,
      'Maritim & Udara': 0,
      Koleksi: 0,
      'Gaya Hidup': 0,
    };
    for (const item of CEO_PERSONAL_ASSETS_100) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const totalOwnedValue = useMemo(
    () =>
      CEO_PERSONAL_ASSETS_100.filter((a) => ownedIds.includes(a.id)).reduce(
        (sum, a) => sum + a.price,
        0
      ),
    [ownedIds]
  );

  const filteredAssets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const base = CEO_PERSONAL_ASSETS_100.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      const isOwned = ownedIds.includes(a.id);
      if (ownershipFilter === 'owned' && !isOwned) return false;
      if (ownershipFilter === 'unowned' && isOwned) return false;
      if (
        query &&
        !a.name.toLowerCase().includes(query) &&
        !a.tierLabel.toLowerCase().includes(query) &&
        !a.description.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
    return [...base].sort((a, b) => a.price - b.price);
  }, [categoryFilter, ownershipFilter, searchQuery, ownedIds]);

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Aset &amp; Gaya Hidup Pribadi CEO ({ownedIds.length}/{CEO_PERSONAL_ASSETS_100.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Koleksi kesuksesan pribadi {state.ceoName} yang dibeli dari gaji &amp; dividen CEO sendiri. Sepenuhnya terpisah dari kas &amp; performa bisnis.
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0 tabular-nums">
            <span className="text-[11px] text-slate-500 block">Gaji / Dividen CEO per Bulan</span>
            <span className="font-mono text-sm sm:text-base font-bold text-emerald-700">
              +{formatCompactIDR(state.ceoSalary)}/bln
            </span>
          </div>
        </div>

        {/* Personal Wealth Summary Strip */}
        <div
          className={`bg-white border border-slate-200 rounded-xl grid grid-cols-1 ${
            deviceMode === 'hp' ? '' : 'sm:grid-cols-3 sm:divide-y-0 sm:divide-x'
          } divide-y divide-slate-200`}
        >
          <div className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">Dompet Pribadi CEO</span>
              <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {formatIDR(personalCash)}
              </span>
            </div>
          </div>
          <div className="p-4">
            <span className="text-[11px] text-slate-500 block">Total Nilai Aset Pribadi</span>
            <span className="font-mono text-base font-bold text-amber-700 tabular-nums">
              {formatIDR(totalOwnedValue)}
            </span>
          </div>
          <div className="p-4">
            <span className="text-[11px] text-slate-500 block">Net Worth Pribadi Total</span>
            <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {formatIDR(personalCash + totalOwnedValue)}
            </span>
          </div>
        </div>

        {/* Category Filter + Search & Ownership Controls */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit max-w-full">
            {CATEGORY_ORDER.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {cat === 'all' ? 'Semua' : cat} ({categoryCounts[cat]})
              </button>
            ))}
          </div>

          <div
            className={`flex ${
              deviceMode === 'hp' ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'
            } gap-2 justify-between`}
          >
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari aset (misal: villa, jet, arloji, mewah)..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg self-start">
              {(
                [
                  { id: 'all', label: `Tampil (${filteredAssets.length})` },
                  { id: 'unowned', label: 'Belum Dibeli' },
                  { id: 'owned', label: `Dimiliki (${ownedIds.length})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOwnershipFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    ownershipFilter === opt.id
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 100 Personal Luxury Items Grid */}
        {filteredAssets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Tidak ada aset pribadi yang cocok dengan filter pencarian saat ini.
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 ${
              deviceMode === 'hp' ? '' : 'sm:grid-cols-2 lg:grid-cols-3'
            } gap-4`}
          >
            {filteredAssets.map((item) => {
              const owned = ownedIds.includes(item.id);
              const canAfford = personalCash >= item.price;
              const Icon = getCategoryIcon(item.category);

              return (
                <article
                  key={item.id}
                  className={`bg-white border rounded-xl p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                    owned ? 'border-amber-400 bg-amber-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            owned
                              ? 'bg-amber-100 border-amber-300 text-amber-800'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] font-medium text-slate-500 block truncate">
                            {item.category} · Kelas {item.tierLabel}
                          </span>
                          <h3 className="font-display font-bold text-sm text-slate-900 leading-snug">
                            {item.name}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatCompactIDR(item.price)}
                    </span>

                    {owned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Dimiliki
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyPersonalAsset(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        {canAfford ? 'Beli Pribadi' : 'Dana Kurang'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
