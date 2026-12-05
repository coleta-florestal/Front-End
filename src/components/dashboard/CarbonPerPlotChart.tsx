import { formatNumber } from '@/components/processing/ProcessingSummaryCard';
import { formatCurrencyBrl, PlotCarbonDashboardItem } from '@/types/carbon';

const CHART_HEIGHT_PX = 188;
const MIN_BAR_HEIGHT_PX = 12;

interface CarbonPerPlotChartProps {
  items: PlotCarbonDashboardItem[];
}

export function CarbonPerPlotChart({ items }: CarbonPerPlotChartProps) {
  const maxCo2 = items.reduce((max, item) => Math.max(max, item.co2EquivalentT ?? 0), 0);

  return (
    <section
      id="dashboard-carbono-grafico"
      className="flex flex-col rounded-3xl border border-[#D7D0C2] bg-white p-5 sm:p-6"
    >
      <h3 className="font-newsreader text-[22px] font-semibold text-verde-mata">
        Carbono por talhão (tCO₂e)
      </h3>
      <p className="mt-1 text-sm text-[#848079]">
        Sequestro equivalente estimado e créditos elegíveis após reserva técnica.
      </p>

      {items.length > 0 ? (
        <ul className="mt-6 flex items-end gap-5 overflow-x-auto pb-2">
          {items.map((item) => {
            const co2 = item.co2EquivalentT ?? 0;
            const hasValue = item.co2EquivalentT != null;
            const barHeight =
              maxCo2 > 0 && hasValue
                ? Math.max(MIN_BAR_HEIGHT_PX, (co2 / maxCo2) * CHART_HEIGHT_PX)
                : MIN_BAR_HEIGHT_PX;

            return (
              <li
                key={item.plotId}
                aria-label={`${item.plotName}: ${hasValue ? `${formatNumber(co2)} tCO₂e` : 'pendente'}`}
                className="flex w-36 shrink-0 flex-col items-center gap-1.5"
              >
                <span className="text-xs font-bold text-verde-mata">
                  {hasValue ? `${formatNumber(co2)} tCO₂e` : 'Pendente'}
                </span>
                <div
                  className="flex w-full items-end"
                  style={{ height: `${CHART_HEIGHT_PX}px` }}
                  aria-hidden="true"
                >
                  <div
                    className={`w-full rounded-lg transition-all duration-500 ${
                      hasValue ? 'bg-verde-mata' : 'bg-[#D7D0C2]'
                    }`}
                    style={{ height: `${barHeight}px` }}
                  />
                </div>
                <span
                  className="w-full truncate text-center text-xs font-semibold text-verde-mata"
                  title={item.plotName}
                >
                  {item.plotName}
                </span>
                <span className="text-[11px] text-[#848079]">
                  {item.eligibleCreditsTco2e != null
                    ? `${formatNumber(item.eligibleCreditsTco2e)} créd. · ${formatCurrencyBrl(item.estimatedRevenueBrl)}`
                    : 'Sem parcelas concluídas'}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-[#848079]">Sem talhões cadastrados para o gráfico.</p>
      )}
    </section>
  );
}
