'use client';

import { useState } from 'react';
import Button from '@/components/core/Button';
import { Input } from '@/components/core/Input';
import { Select } from '@/components/core/Select';
import { formatNumber } from '@/components/processing/ProcessingSummaryCard';
import {
  CARBON_MESSAGES,
  CarbonCalculationResult,
  CarbonScenario,
  CarbonScenarioComparison,
  formatCurrencyBrl,
} from '@/types/carbon';

export interface CarbonResultSectionProps {
  result: CarbonCalculationResult | null;
  scenarios: CarbonScenario[];
  comparison: CarbonScenarioComparison | null;
  savingScenario: boolean;
  deletingScenarioId: string | null;
  scenarioMessage: string | null;
  scenarioError: string | null;
  onSaveScenario: (name: string, notes: string) => Promise<boolean>;
  onDeleteScenario: (scenarioId: string) => Promise<void>;
  onCompareScenarios: (comparison: CarbonScenarioComparison | null) => void;
}

const th = 'px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#6D786E]';
const td = 'px-3 py-2 text-sm text-verde-mata';

export function CarbonResultSection({
  result,
  scenarios,
  comparison,
  savingScenario,
  deletingScenarioId,
  scenarioMessage,
  scenarioError,
  onSaveScenario,
  onDeleteScenario,
  onCompareScenarios,
}: CarbonResultSectionProps) {
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioNotes, setScenarioNotes] = useState('');
  const [localScenarioError, setLocalScenarioError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CarbonScenario | null>(null);

  const [selectedAId, setSelectedAId] = useState('');
  const [selectedBId, setSelectedBId] = useState('');
  const [compareError, setCompareError] = useState<string | null>(null);

  const effectiveAId = scenarios.some((s) => s.id === selectedAId)
    ? selectedAId
    : (scenarios[0]?.id ?? '');
  const effectiveBId = scenarios.some((s) => s.id === selectedBId)
    ? selectedBId
    : (scenarios[1]?.id ?? scenarios[0]?.id ?? '');

  const handleSaveScenarioClick = async () => {
    setLocalScenarioError(null);
    if (!scenarioName.trim()) {
      setLocalScenarioError(CARBON_MESSAGES.MSG_C09);
      return;
    }
    const ok = await onSaveScenario(scenarioName.trim(), scenarioNotes.trim());
    if (ok) {
      setScenarioName('');
      setScenarioNotes('');
    }
  };

  const handleCompareClick = () => {
    setCompareError(null);
    if (scenarios.length < 2) {
      setCompareError(CARBON_MESSAGES.MSG_C12);
      onCompareScenarios(null);
      return;
    }
    if (effectiveAId === effectiveBId) {
      setCompareError(CARBON_MESSAGES.MSG_C11);
      onCompareScenarios(null);
      return;
    }
    const scenarioA = scenarios.find((s) => s.id === effectiveAId);
    const scenarioB = scenarios.find((s) => s.id === effectiveBId);
    if (!scenarioA || !scenarioB) return;
    onCompareScenarios({ scenarioA, scenarioB });
  };

  const formatDeltaPct = (a: number, b: number) => {
    if (a === 0) return '—';
    const pct = ((b - a) / a) * 100;
    const sign = pct > 0 ? '+' : '';
    return `${sign}${formatNumber(pct, 1)}%`;
  };

  const formatDeltaValue = (a: number, b: number, unit: string) => {
    const diff = b - a;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${formatNumber(diff)} ${unit}`;
  };

  return (
    <div className="flex flex-col gap-4">
      {result && (
        <section
          id="carbono-resultado"
          aria-live="polite"
          className="flex flex-col gap-4 rounded-2xl border border-[#B8D8BE] bg-[#EEF3EE] p-4 lg:p-6"
        >
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-newsreader text-2xl font-semibold text-verde-mata">
                Estoque de carbono e créditos estimados
              </h2>
              <p className="text-sm text-[#6D786E]">
                {result.context.plotName} ·{' '}
                {result.context.parameters.calculationMethod === 'DIRECT_ALLOMETRIC'
                  ? `Equação alométrica (${result.context.parameters.carbonEquationName ?? '—'})`
                  : `Método IPCC via ${result.context.volumetricEquationName}`}
              </p>
            </div>
            <span className="w-fit rounded-full border border-[#B8D8BE] bg-white px-3 py-1 text-xs font-bold text-verde-mata">
              Buffer {formatNumber(result.context.parameters.bufferPercent, 0)}% ·{' '}
              {formatCurrencyBrl(result.context.parameters.creditPriceBrl)}/tCO₂e
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6D786E]">
                Biomassa total
              </dt>
              <dd className="mt-1 font-semibold text-verde-mata">
                {result.totals.estimatedTotalBiomassT != null
                  ? `${formatNumber(result.totals.estimatedTotalBiomassT)} t`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6D786E]">
                Estoque de carbono
              </dt>
              <dd className="mt-1 font-semibold text-verde-mata">
                {result.totals.estimatedTotalCarbonTC != null
                  ? `${formatNumber(result.totals.estimatedTotalCarbonTC)} tC`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6D786E]">
                Sequestro equivalente
              </dt>
              <dd className="mt-1 font-semibold text-verde-mata">
                {result.totals.estimatedTotalCo2eT != null
                  ? `${formatNumber(result.totals.estimatedTotalCo2eT)} tCO₂e`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6D786E]">
                Créditos elegíveis
              </dt>
              <dd className="mt-1 font-semibold text-verde-mata">
                {result.totals.eligibleCreditsTco2e != null
                  ? `${formatNumber(result.totals.eligibleCreditsTco2e)} tCO₂e`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-white p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6D786E]">
                Receita estimada
              </dt>
              <dd className="mt-1 font-semibold text-verde-mata">
                {formatCurrencyBrl(result.totals.estimatedRevenueBrl)}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-1 text-sm text-[#6D786E]">
            <span id="carbono-selo-alturas">
              Alturas no cálculo: {result.heightSummary.measured} medidas ·{' '}
              {result.heightSummary.estimated} estimadas pela relação hipsométrica ·{' '}
              {result.heightSummary.missing} sem altura
            </span>
            <span id="carbono-selo-arvores">
              Árvores elegíveis: {result.totals.eligibleTrees} de {result.totals.totalTrees} (
              {result.totals.excludedDeadOrFailedTrees} mortas/falhas desconsideradas)
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl bg-white p-3">
            <table className="w-full min-w-180 text-left">
              <thead>
                <tr>
                  <th className={th}>Parcela</th>
                  <th className={`${th} text-right`}>Área (m²)</th>
                  <th className={`${th} text-right`}>Elegíveis</th>
                  <th className={`${th} text-right`}>Biomassa aérea (t)</th>
                  <th className={`${th} text-right`}>Biomassa raiz (t)</th>
                  <th className={`${th} text-right`}>Carbono (tC)</th>
                  <th className={`${th} text-right`}>CO₂e (tCO₂e)</th>
                  <th className={`${th} text-right`}>CO₂e/ha</th>
                  <th className={`${th} text-right`}>Créditos/ha</th>
                </tr>
              </thead>
              <tbody>
                {result.subPlots.map((sp) => (
                  <tr key={sp.id ?? sp.name} className="border-t border-[#E8E4DA]">
                    <td className={td}>{sp.name}</td>
                    <td className={`${td} text-right`}>{formatNumber(sp.areaM2, 0)}</td>
                    <td className={`${td} text-right`}>
                      {sp.eligibleTrees} de {sp.totalTrees}
                    </td>
                    <td className={`${td} text-right`}>{formatNumber(sp.abovegroundBiomassT)}</td>
                    <td className={`${td} text-right`}>{formatNumber(sp.belowgroundBiomassT)}</td>
                    <td className={`${td} text-right`}>{formatNumber(sp.carbonStockTC)}</td>
                    <td className={`${td} text-right`}>{formatNumber(sp.co2EquivalentT)}</td>
                    <td className={`${td} text-right`}>{formatNumber(sp.co2EquivalentPerHaT)}</td>
                    <td className={`${td} text-right`}>{formatNumber(sp.eligibleCreditsPerHa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section
        id="carbono-cenarios"
        className="flex flex-col gap-4 rounded-2xl border border-[#D7D0C2] bg-white p-4 lg:p-6"
      >
        <div>
          <h3 className="font-newsreader text-xl font-semibold text-verde-mata">
            Cenários de simulação de carbono
          </h3>
          <p className="text-sm text-[#6D786E]">
            Salve combinações de parâmetros e preços para comparar cenários conservadores e
            otimistas deste talhão.
          </p>
        </div>

        {result && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <Input
              id="cenario-nome"
              label="Nome do cenário"
              value={scenarioName}
              onChange={(e) => {
                setScenarioName(e.target.value);
                setLocalScenarioError(null);
              }}
              placeholder="ex. Cenário Base 2026"
            />
            <Input
              id="cenario-observacoes"
              label="Observações (opcional)"
              value={scenarioNotes}
              onChange={(e) => setScenarioNotes(e.target.value)}
              placeholder="ex. Referência Verra VCS buffer 20%"
            />
            <Button
              type="button"
              label={savingScenario ? 'Salvando...' : 'Salvar cenário'}
              onClick={handleSaveScenarioClick}
              disabled={savingScenario}
              className="cursor-pointer rounded-xl bg-verde-mata px-5 py-2.5 text-sm font-bold text-white hover:bg-verde-mata/90"
            />
          </div>
        )}

        {(localScenarioError || scenarioError) && (
          <p role="alert" className="text-sm font-medium text-coral-flor">
            {localScenarioError ?? scenarioError}
          </p>
        )}

        {scenarioMessage && (
          <p
            role="status"
            className="rounded-xl bg-[#E8F0EA] px-4 py-2.5 text-sm font-medium text-verde-mata"
          >
            {scenarioMessage}
          </p>
        )}

        {scenarios.length === 0 ? (
          <p className="text-sm text-[#6D786E]">
            Nenhum cenário salvo neste talhão ainda. Processe os dados acima para salvar o primeiro
            cenário.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {scenarios.map((scenario) => (
              <li
                key={scenario.id}
                data-carbon-scenario={scenario.name}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E8E4DA] bg-[#FAF8F3] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-newsreader text-lg font-semibold text-verde-mata">
                    {scenario.name}
                  </span>
                  <span className="text-xs text-[#6D786E]">
                    Buffer {formatNumber(scenario.bufferPercent, 0)}% ·{' '}
                    {formatCurrencyBrl(scenario.creditPriceBrl)}/tCO₂e ·{' '}
                    {formatNumber(scenario.eligibleCreditsTco2e)} tCO₂e ·{' '}
                    {formatCurrencyBrl(scenario.estimatedRevenueBrl)}
                  </span>
                  {scenario.notes && (
                    <span className="text-xs text-[#848079]">{scenario.notes}</span>
                  )}
                </div>

                <Button
                  type="button"
                  label="Excluir"
                  onClick={() => setPendingDelete(scenario)}
                  disabled={deletingScenarioId === scenario.id}
                  className="cursor-pointer rounded-xl border border-[#D7D0C2] bg-white px-4 py-2 text-xs font-bold text-[#A84A3F] shadow-none hover:bg-[#FDF6E1]"
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        id="carbono-comparacao"
        className="flex flex-col gap-4 rounded-2xl border border-[#D7D0C2] bg-white p-4 lg:p-6"
      >
        <h3 className="font-newsreader text-xl font-semibold text-verde-mata">
          Comparação de cenários
        </h3>

        {scenarios.length < 2 ? (
          <p role="status" className="text-sm text-[#6D786E]">
            {CARBON_MESSAGES.MSG_C12}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <Select
                id="comparar-cenario-a"
                label="Cenário A (Referência)"
                value={effectiveAId}
                options={scenarios.map((s) => ({ value: s.id, label: s.name }))}
                onChange={(e) => {
                  setSelectedAId(e.target.value);
                  setCompareError(null);
                }}
              />
              <Select
                id="comparar-cenario-b"
                label="Cenário B (Comparado)"
                value={effectiveBId}
                options={scenarios.map((s) => ({ value: s.id, label: s.name }))}
                onChange={(e) => {
                  setSelectedBId(e.target.value);
                  setCompareError(null);
                }}
              />
              <Button
                type="button"
                label="Comparar cenários"
                onClick={handleCompareClick}
                className="cursor-pointer rounded-xl bg-verde-mata px-5 py-2.5 text-sm font-bold text-white hover:bg-verde-mata/90"
              />
            </div>

            {compareError && (
              <p role="alert" className="text-sm font-medium text-coral-flor">
                {compareError}
              </p>
            )}

            {comparison && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-150 text-left">
                  <thead>
                    <tr>
                      <th className={th}>Indicador</th>
                      <th className={`${th} text-right`}>{comparison.scenarioA.name}</th>
                      <th className={`${th} text-right`}>{comparison.scenarioB.name}</th>
                      <th className={`${th} text-right`}>Diferença (B − A)</th>
                      <th className={`${th} text-right`}>Variação (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-[#E8E4DA]">
                      <td className={td}>Biomassa total (t)</td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioA.totalBiomassT)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioB.totalBiomassT)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaValue(
                          comparison.scenarioA.totalBiomassT,
                          comparison.scenarioB.totalBiomassT,
                          't',
                        )}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaPct(
                          comparison.scenarioA.totalBiomassT,
                          comparison.scenarioB.totalBiomassT,
                        )}
                      </td>
                    </tr>
                    <tr className="border-t border-[#E8E4DA]">
                      <td className={td}>Estoque de carbono (tC)</td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioA.carbonStockTC)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioB.carbonStockTC)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaValue(
                          comparison.scenarioA.carbonStockTC,
                          comparison.scenarioB.carbonStockTC,
                          'tC',
                        )}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaPct(
                          comparison.scenarioA.carbonStockTC,
                          comparison.scenarioB.carbonStockTC,
                        )}
                      </td>
                    </tr>
                    <tr className="border-t border-[#E8E4DA]">
                      <td className={td}>Sequestro equivalente (tCO₂e)</td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioA.co2EquivalentT)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioB.co2EquivalentT)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaValue(
                          comparison.scenarioA.co2EquivalentT,
                          comparison.scenarioB.co2EquivalentT,
                          'tCO₂e',
                        )}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaPct(
                          comparison.scenarioA.co2EquivalentT,
                          comparison.scenarioB.co2EquivalentT,
                        )}
                      </td>
                    </tr>
                    <tr className="border-t border-[#E8E4DA]">
                      <td className={td}>Créditos elegíveis (tCO₂e)</td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioA.eligibleCreditsTco2e)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatNumber(comparison.scenarioB.eligibleCreditsTco2e)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaValue(
                          comparison.scenarioA.eligibleCreditsTco2e,
                          comparison.scenarioB.eligibleCreditsTco2e,
                          'tCO₂e',
                        )}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaPct(
                          comparison.scenarioA.eligibleCreditsTco2e,
                          comparison.scenarioB.eligibleCreditsTco2e,
                        )}
                      </td>
                    </tr>
                    <tr className="border-t border-[#E8E4DA] font-semibold">
                      <td className={td}>Receita estimada (R$)</td>
                      <td className={`${td} text-right`}>
                        {formatCurrencyBrl(comparison.scenarioA.estimatedRevenueBrl)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatCurrencyBrl(comparison.scenarioB.estimatedRevenueBrl)}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatCurrencyBrl(
                          comparison.scenarioB.estimatedRevenueBrl -
                            comparison.scenarioA.estimatedRevenueBrl,
                        )}
                      </td>
                      <td className={`${td} text-right`}>
                        {formatDeltaPct(
                          comparison.scenarioA.estimatedRevenueBrl,
                          comparison.scenarioB.estimatedRevenueBrl,
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-scenario-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FAF8F3] p-8 shadow-xl">
            <h2
              id="delete-scenario-modal-title"
              className="font-serif text-xl font-bold text-[#A84A3F]"
            >
              Excluir cenário de carbono
            </h2>
            <p className="mt-2 text-sm text-[#6D786E]">
              Tem certeza que deseja excluir o cenário <strong>{pendingDelete.name}</strong>? Esta
              ação não pode ser desfeita.
            </p>
            <div className="mt-6 flex items-center justify-between gap-4">
              <Button
                type="button"
                label="Cancelar"
                onClick={() => setPendingDelete(null)}
                className="w-full cursor-pointer rounded-xl border-2 border-[#D7D0C2] bg-transparent px-5 py-2.5 text-sm font-bold text-verde-mata shadow-none hover:bg-[#E4EDE2]/50"
              />
              <Button
                type="button"
                label="Confirmar exclusão"
                onClick={async () => {
                  const id = pendingDelete.id;
                  setPendingDelete(null);
                  await onDeleteScenario(id);
                }}
                className="w-full cursor-pointer rounded-xl bg-[#A84A3F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#8A3A31]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
