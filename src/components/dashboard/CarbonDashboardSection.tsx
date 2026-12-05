import Link from 'next/link';
import { CarbonPerPlotChart } from '@/components/dashboard/CarbonPerPlotChart';
import { formatNumber } from '@/components/processing/ProcessingSummaryCard';
import {
  CARBON_MESSAGES,
  CARBON_SPECIES_PRESETS,
  FarmCarbonDashboardSummary,
  formatCurrencyBrl,
} from '@/types/carbon';

interface CarbonDashboardSectionProps {
  farmId: string;
  carbon?: FarmCarbonDashboardSummary;
  failed: boolean;
  loading: boolean;
  isAdmin?: boolean;
}

function CarbonStatCard({
  label,
  value,
  subtitle,
}: {
  label: string;
  value: string;
  subtitle: string;
}) {
  return (
    <article className="flex min-w-0 flex-col rounded-3xl border border-[#D7D0C2] bg-white p-5 sm:p-6">
      <span className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#848079]">
        {label}
      </span>
      <strong className="mb-2 font-newsreader text-2xl font-semibold leading-tight text-verde-mata sm:text-[26px] xl:text-[28px]">
        {value}
      </strong>
      <span className="text-sm text-[#848079]">{subtitle}</span>
    </article>
  );
}

export function CarbonDashboardSection({
  farmId,
  carbon,
  failed,
  loading,
  isAdmin = false,
}: CarbonDashboardSectionProps) {
  if (loading) {
    return (
      <p className="text-sm text-verde-mata/60">Calculando indicadores de carbono e créditos...</p>
    );
  }

  if (failed) {
    return (
      <p role="alert" className="text-sm font-medium text-coral-flor">
        {CARBON_MESSAGES.MSG_C14}
      </p>
    );
  }

  if (!carbon) return null;

  const firstPlotId = carbon.byPlot[0]?.plotId;
  const presetLabel =
    CARBON_SPECIES_PRESETS[carbon.config.speciesPreset]?.label ?? carbon.config.speciesPreset;

  return (
    <section id="dashboard-carbono" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-newsreader text-2xl font-semibold text-verde-mata">
            Estoque de Carbono e Créditos (tCO₂e)
          </h2>
          <p className="text-sm text-[#6D786E]">
            {presetLabel} · Db {formatNumber(carbon.config.woodDensityTM3)} t/m³ · CF{' '}
            {formatNumber(carbon.config.carbonFraction)} · Buffer{' '}
            {formatNumber(carbon.config.bufferPercent, 0)}% ·{' '}
            {formatCurrencyBrl(carbon.config.creditPriceBrl)}/tCO₂e
          </p>
        </div>

        {isAdmin && firstPlotId && (
          <Link
            href={`/platform/fazendas/${encodeURIComponent(farmId)}/${encodeURIComponent(firstPlotId)}/processamento`}
            className="w-fit rounded-xl border border-[#D7D0C2] bg-white px-4 py-2 text-xs font-bold text-verde-mata transition-colors hover:border-verde-mata hover:bg-[#E8F0EA]"
          >
            Ajustar parâmetros de carbono
          </Link>
        )}
      </div>

      {carbon.plotsWithCarbon === 0 ? (
        <div
          id="dashboard-carbono-vazio"
          role="status"
          className="rounded-3xl border border-[#D7D0C2] bg-white p-6 text-sm text-[#6D786E]"
        >
          {CARBON_MESSAGES.MSG_C13}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4 xl:gap-6">
            <CarbonStatCard
              label="Estoque de carbono"
              value={`${formatNumber(carbon.totalCarbonStockTC)} tC`}
              subtitle={`${formatNumber(carbon.totalBiomassT)} t de biomassa`}
            />
            <CarbonStatCard
              label="Sequestro equivalente"
              value={`${formatNumber(carbon.totalCo2EquivalentT)} tCO₂e`}
              subtitle={
                carbon.isCarbonTotalPartial
                  ? `parcial: ${carbon.plotsWithCarbon} de ${carbon.totalPlots} talhões`
                  : `${formatNumber(carbon.meanCo2EquivalentPerHa)} tCO₂e/ha`
              }
            />
            <CarbonStatCard
              label="Créditos elegíveis"
              value={`${formatNumber(carbon.totalEligibleCreditsTco2e)} tCO₂e`}
              subtitle={`após buffer de ${formatNumber(carbon.config.bufferPercent, 0)}%`}
            />
            <CarbonStatCard
              label="Receita estimada"
              value={formatCurrencyBrl(carbon.totalEstimatedRevenueBrl)}
              subtitle={`${formatCurrencyBrl(carbon.config.creditPriceBrl)} / crédito`}
            />
          </div>

          <CarbonPerPlotChart items={carbon.byPlot} />
        </>
      )}
    </section>
  );
}
