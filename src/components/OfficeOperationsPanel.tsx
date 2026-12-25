import React from 'react';
import {
  ArrowUpRight,
  Building,
  CheckCircle2,
  Cpu,
  HeartHandshake,
  Layers,
  Wrench,
} from 'lucide-react';
import { CompanyState, DepartmentId, DeviceMode, OfficeSubView } from '../types/game';
import {
  COMPANY_ASSETS_CATALOG,
  COMPANY_BENEFITS_10,
  DIVISION_EQUIPMENT_SPECS,
  getCompanyAssetUpgradeCost,
  getCompanyBenefitUpgradeCost,
  getDivisionEquipmentUpgradeCost,
} from '../data/corporateUpgrades';
import { MonthlyProjection, getCorporateUpgradeEffects } from '../utils/simulation';
import { DEPARTMENT_META, formatCompactIDR } from '../utils/formatters';

interface OfficeOperationsPanelProps {
  state: CompanyState;
  projection: MonthlyProjection;
  deviceMode: DeviceMode;
  subTab: OfficeSubView;
  onChangeSubTab: (tab: OfficeSubView) => void;
  onUpgradeBenefit: (benefitId: string) => void;
  onUpgradeEquipment: (department: DepartmentId) => void;
  onUpgradeAsset: (assetId: string) => void;
}

export const OfficeOperationsPanel: React.FC<OfficeOperationsPanelProps> = ({
  state,
  projection,
  deviceMode,
  subTab,
  onChangeSubTab,
  onUpgradeBenefit,
  onUpgradeEquipment,
  onUpgradeAsset,
}) => {
  const corp = getCorporateUpgradeEffects(state);
  const benefitsMap = state.companyBenefits ?? {};
  const equipMap = state.divisionEquipment ?? {};
  const assetsMap = state.companyAssets ?? {};

  const totalBenefitLevels = COMPANY_BENEFITS_10.reduce(
    (s, b) => s + (benefitsMap[b.id] ?? 0),
    0
  );
  const maxBenefitLevels = COMPANY_BENEFITS_10.reduce((s, b) => s + b.maxLevel, 0);

  const totalEquipLevels = DIVISION_EQUIPMENT_SPECS.reduce(
    (s, e) => s + (equipMap[e.department] ?? 0),
    0
  );
  const maxEquipLevels = DIVISION_EQUIPMENT_SPECS.reduce((s, e) => s + e.maxLevel, 0);

  const totalAssetLevels = COMPANY_ASSETS_CATALOG.reduce(
    (s, a) => s + (assetsMap[a.id] ?? 0),
    0
  );
  const maxAssetLevels = COMPANY_ASSETS_CATALOG.reduce((s, a) => s + a.maxLevel, 0);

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
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Benefit, Peralatan Divisi &amp; Aset Perusahaan
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Tingkatkan kesejahteraan tim, peralatan kerja tiap divisi, serta fasilitas kantor untuk mendongkrak kinerja bulanan.
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0 tabular-nums">
            <span className="text-[11px] text-slate-500 block">Beban Bulanan Fasilitas &amp; Benefit</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900">
              -{formatCompactIDR(corp.totalUpkeepCost)}/bln
            </span>
          </div>
        </div>

        {/* Summary Strip */}
        <div
          className={`bg-white border border-slate-200 rounded-xl grid grid-cols-2 ${
            deviceMode === 'hp' ? '' : 'lg:grid-cols-4 lg:divide-y-0 lg:divide-x'
          } divide-y divide-slate-200`}
        >
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">10 Company Benefit</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {totalBenefitLevels}/{maxBenefitLevels} Level
            </span>
            <span className="text-[11px] text-slate-500 block tabular-nums">
              Biaya -{formatCompactIDR(corp.benefitsMonthlyCost)}/bln
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Peralatan Divisi</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {totalEquipLevels}/{maxEquipLevels} Level
            </span>
            <span className="text-[11px] text-slate-500 block tabular-nums">
              Perawatan -{formatCompactIDR(corp.equipmentMonthlyUpkeep)}/bln
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Aset Operasional Kantor</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {totalAssetLevels}/{maxAssetLevels} Level
            </span>
            <span className="text-[11px] text-slate-500 block tabular-nums">
              Perawatan -{formatCompactIDR(corp.assetsMonthlyUpkeep)}/bln
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Efek Gabungan Aktif</span>
            <span className="font-mono text-xs sm:text-sm font-bold text-emerald-700 tabular-nums">
              Output +{corp.companyOutputPct}% · Kualitas +{corp.qualityBonus}%
            </span>
            <span className="text-[11px] text-slate-500 block tabular-nums">
              Moral +{corp.moraleDelta}/bln · Happy +{corp.happinessDelta}/bln
            </span>
          </div>
        </div>

        {/* Sub-tab Switcher */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          {(
            [
              {
                id: 'benefits',
                label: '10 Company Benefit',
                icon: HeartHandshake,
                activeClass: 'bg-emerald-700 text-white',
              },
              {
                id: 'equipment',
                label: 'Peralatan Divisi',
                icon: Wrench,
                activeClass: 'bg-sky-700 text-white',
              },
              {
                id: 'assets',
                label: 'Aset Perusahaan',
                icon: Layers,
                activeClass: 'bg-indigo-700 text-white',
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? tab.activeClass : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: 10 Company Benefits */}
        {subTab === 'benefits' && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
            {COMPANY_BENEFITS_10.map((ben, idx) => {
              const currentLevel = benefitsMap[ben.id] ?? 0;
              const isMax = currentLevel >= ben.maxLevel;
              const nextLevel = currentLevel + 1;
              const upgradeCost = isMax ? 0 : getCompanyBenefitUpgradeCost(ben, nextLevel);
              const currentMonthly = currentLevel * ben.monthlyPerHeadCost * Math.max(1, projection.headcount);
              const nextMonthly = nextLevel * ben.monthlyPerHeadCost * Math.max(1, projection.headcount);
              const canAfford = !isMax && state.cash >= upgradeCost;

              return (
                <div
                  key={ben.id}
                  className={`p-4 sm:px-5 flex flex-col ${
                    deviceMode === 'hp' ? '' : 'lg:flex-row lg:items-center'
                  } justify-between gap-3.5 hover:bg-slate-50/60 transition-colors`}
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                        {ben.name}
                      </h3>
                      <span className="text-[11px] font-medium text-slate-500">
                        · {ben.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{ben.description}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] tabular-nums">
                      <span className="font-semibold text-emerald-700">
                        Efek/Level: {ben.perLevelEffects.summaryText}
                      </span>
                      <span className="text-slate-500">
                        Biaya berjalan:{' '}
                        <strong className="font-mono text-slate-800">
                          {currentLevel > 0 ? `-${formatCompactIDR(currentMonthly)}/bln` : 'Rp 0/bln'}
                        </strong>
                        {!isMax && ` → -${formatCompactIDR(nextMonthly)}/bln`}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`flex flex-col ${
                      deviceMode === 'hp' ? '' : 'sm:flex-row sm:items-center lg:flex-col lg:items-end'
                    } justify-between gap-2.5 shrink-0 w-full ${deviceMode === 'hp' ? '' : 'lg:w-auto'}`}
                  >
                    <div
                      className={`flex items-center gap-2 ${
                        deviceMode === 'hp' ? 'w-full' : 'w-full sm:w-auto'
                      }`}
                    >
                      <div
                        className={`h-2 bg-slate-200 rounded-full overflow-hidden ${
                          deviceMode === 'hp' ? 'flex-1' : 'flex-1 sm:flex-none sm:w-28'
                        }`}
                      >
                        <div
                          className="h-full bg-emerald-600 transition-all duration-200"
                          style={{ width: `${Math.round((currentLevel / ben.maxLevel) * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-800 tabular-nums shrink-0">
                        Lv.{currentLevel}/{ben.maxLevel}
                      </span>
                    </div>

                    {isMax ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Level Maksimal
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeBenefit(ben.id)}
                        className={`${
                          deviceMode === 'hp' ? 'w-full' : 'w-full sm:w-auto'
                        } inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        Upgrade Lv.{nextLevel} · {formatCompactIDR(upgradeCost)}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: Division Equipment */}
        {subTab === 'equipment' && (
          <div className={`grid grid-cols-1 ${deviceMode === 'hp' ? '' : 'md:grid-cols-2'} gap-4`}>
            {DIVISION_EQUIPMENT_SPECS.map((spec) => {
              const deptMeta = DEPARTMENT_META[spec.department];
              const currentLevel = equipMap[spec.department] ?? 0;
              const isMax = currentLevel >= spec.maxLevel;
              const nextLevel = currentLevel + 1;
              const upgradeCost = isMax ? 0 : getDivisionEquipmentUpgradeCost(spec, nextLevel);
              const canAfford = !isMax && state.cash >= upgradeCost;
              const tierLabel = spec.tierNames[currentLevel] ?? `Lv.${currentLevel}`;
              const deptOutputBonus = currentLevel * spec.outputPctPerLevel;
              const deptQualityBonus = currentLevel * spec.qualityBonusPerLevel;
              const deptKpiBonus = currentLevel * spec.kpiBonusPerLevel;

              return (
                <article
                  key={spec.department}
                  className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${deptMeta.accentBg}`} />
                        <span className="text-xs font-semibold text-slate-600 truncate">
                          Divisi {deptMeta.shortName}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-900 tabular-nums shrink-0">
                        Lv.{currentLevel}/{spec.maxLevel}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900">
                        {spec.name}
                      </h3>
                      <p className="text-xs font-medium text-sky-700 mt-0.5">
                        Saat ini: {tierLabel}
                      </p>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-sky-600 transition-all duration-200"
                          style={{ width: `${Math.round((currentLevel / spec.maxLevel) * 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {spec.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px] tabular-nums">
                      <div>
                        <span className="text-slate-500 block">Output Divisi</span>
                        <span className="font-mono font-bold text-emerald-700">
                          +{deptOutputBonus}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Kualitas Kerja</span>
                        <span className="font-mono font-bold text-slate-900">
                          +{deptQualityBonus}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Bonus KPI</span>
                        <span className="font-mono font-bold text-indigo-700">
                          +{deptKpiBonus} poin
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Upkeep: -{formatCompactIDR(currentLevel * spec.monthlyUpkeepPerLevel)}/bln
                    </span>

                    {isMax ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Maksimal
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeEquipment(spec.department)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        Lv.{nextLevel} · {formatCompactIDR(upgradeCost)}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* TAB 3: Company Assets */}
        {subTab === 'assets' && (
          <div className={`grid grid-cols-1 ${deviceMode === 'hp' ? '' : 'md:grid-cols-2'} gap-4`}>
            {COMPANY_ASSETS_CATALOG.map((asset) => {
              const currentLevel = assetsMap[asset.id] ?? 0;
              const isMax = currentLevel >= asset.maxLevel;
              const nextLevel = currentLevel + 1;
              const upgradeCost = isMax ? 0 : getCompanyAssetUpgradeCost(asset, nextLevel);
              const canAfford = !isMax && state.cash >= upgradeCost;

              return (
                <article
                  key={asset.id}
                  className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${
                    currentLevel > 0 ? 'border-indigo-200' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-medium text-indigo-700 block">
                          {asset.category}
                        </span>
                        <h3 className="font-display font-bold text-base text-slate-900">
                          {asset.name}
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-900 tabular-nums shrink-0">
                        Lv.{currentLevel}/{asset.maxLevel}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{asset.description}</p>

                    <div className="pt-2 border-t border-slate-100 text-[11px] space-y-1 tabular-nums">
                      <p className="font-semibold text-emerald-700">
                        Dampak/Level: {asset.effectsPerLevel.summaryText}
                      </p>
                      <p className="text-slate-500">
                        Biaya perawatan:{' '}
                        <strong className="font-mono text-slate-800">
                          {currentLevel > 0
                            ? `-${formatCompactIDR(currentLevel * asset.monthlyUpkeepPerLevel)}/bln`
                            : 'Belum dimiliki'}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div
                    className={`pt-3 border-t border-slate-100 flex ${
                      deviceMode === 'hp'
                        ? 'flex-col items-stretch gap-2.5'
                        : 'flex-col sm:flex-row sm:items-center justify-between gap-2.5'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 ${
                        deviceMode === 'hp' ? 'w-full' : 'w-full sm:w-auto'
                      }`}
                    >
                      <div
                        className={`h-2 bg-slate-200 rounded-full overflow-hidden ${
                          deviceMode === 'hp' ? 'flex-1' : 'flex-1 sm:flex-none sm:w-24'
                        }`}
                      >
                        <div
                          className="h-full bg-indigo-600 transition-all duration-200"
                          style={{ width: `${Math.round((currentLevel / asset.maxLevel) * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums shrink-0">
                        {Math.round((currentLevel / asset.maxLevel) * 100)}%
                      </span>
                    </div>

                    {isMax ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Optimal
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeAsset(asset.id)}
                        className={`${
                          deviceMode === 'hp' ? 'w-full' : 'w-full sm:w-auto'
                        } inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        {currentLevel === 0 ? 'Beli' : `Upgrade Lv.${nextLevel}`} ·{' '}
                        {formatCompactIDR(upgradeCost)}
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
