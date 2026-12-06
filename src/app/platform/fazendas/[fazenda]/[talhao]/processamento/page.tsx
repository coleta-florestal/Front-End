'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  calculatePlotCarbon,
  createCarbonScenario,
  deleteCarbonScenario,
  getCarbonEquations,
  getCarbonScenarios,
  getEquations,
  getFarm,
  getFarmCarbonConfig,
  getPlot,
  getSubPlotsWithTrees,
  isCurrentUserAdmin,
  NetworkError,
  processPlot,
  resetFarmCarbonConfig,
  summarizeSubPlots,
  updateFarmCarbonConfig,
} from '@/app/api/api';
import Button from '@/components/core/Button';
import { Check } from '@/components/core/Icons';
import { CarbonResultSection } from '@/components/processing/CarbonResultSection';
import {
  CarbonFieldKey,
  CarbonFormValues,
  CarbonStepCard,
  toDecimalInput,
  validateCarbonForm,
} from '@/components/processing/CarbonStepCard';
import { HypsometricStep } from '@/components/processing/HypsometricStep';
import { ProcessingExportActions } from '@/components/processing/ProcessingExportActions';
import { ProcessingPrintReport } from '@/components/processing/ProcessingPrintReport';
import { ProcessingResultDetails } from '@/components/processing/ProcessingResultDetails';
import { ProcessingSummaryCard } from '@/components/processing/ProcessingSummaryCard';
import {
  CoefficientKey,
  Coefficients,
  VolumetricStep,
} from '@/components/processing/VolumetricStep';
import Topbar from '@/components/ui/Topbar';
import { EQUATION_MODELS, isHeightMeasuredForFit } from '@/lib/equations';
import {
  CARBON_MESSAGES,
  CarbonCalculationResult,
  CarbonEquation,
  CarbonParameters,
  CarbonScenario,
  CarbonScenarioComparison,
  DEFAULT_CARBON_PARAMETERS,
} from '@/types/carbon';
import { VolumetricEquation } from '@/types/equation';
import { PrismaFarmRecord, PrismaPlotRecord, PrismaSubPlotRecord } from '@/types/farm';
import { InventoryProcessingResult, ProcessInventoryDto } from '@/types/processing';

interface ProcessamentoPageProps {
  params: Promise<{ fazenda: string; talhao: string }>;
}

const EMPTY_COEFFICIENTS: Coefficients = { beta0: '', beta1: '', beta2: '' };

// Mesma regra do back: todas as parcelas encerradas e pelo menos 2 concluídas
const MIN_COMPLETED_PARCELS = 2;

function getProcessingBlocker(subPlots: PrismaSubPlotRecord[]): string | null {
  const pending = subPlots.filter((subPlot) => subPlot.status !== 'COMPLETED');
  if (pending.length > 0) {
    const names = pending.map((subPlot) => subPlot.name).join(', ');
    return `Encerre todas as parcelas antes de processar. Parcelas pendentes: ${names}.`;
  }
  if (subPlots.length < MIN_COMPLETED_PARCELS) {
    return `São necessárias pelo menos ${MIN_COMPLETED_PARCELS} parcelas concluídas para processar o talhão.`;
  }
  return null;
}

// Aceita "1,85" e "1.85"; campo vazio vira NaN para ser barrado na validação
function parseDecimal(value: string): number {
  const normalized = value.trim().replace(',', '.');
  return normalized === '' ? NaN : Number(normalized);
}

function toInputValue(value: number | null | undefined): string {
  return value == null ? '' : String(value).replace('.', ',');
}

function coefficientsFrom(equation: VolumetricEquation): Coefficients {
  return {
    beta0: toInputValue(equation.beta0),
    beta1: toInputValue(equation.beta1),
    beta2: toInputValue(equation.beta2),
  };
}

function carbonFormFrom(config: CarbonParameters): CarbonFormValues {
  return {
    calculationMethod: config.calculationMethod,
    carbonEquationId: config.carbonEquationId ?? '',
    speciesPreset: config.speciesPreset,
    woodDensityTM3: toDecimalInput(config.woodDensityTM3),
    biomassExpansionFactor: toDecimalInput(config.biomassExpansionFactor),
    rootToShootRatio: toDecimalInput(config.rootToShootRatio),
    carbonFraction: toDecimalInput(config.carbonFraction),
    excludeDeadAndFailed: config.excludeDeadAndFailed,
    bufferPercent: toDecimalInput(config.bufferPercent),
    creditPriceBrl: toDecimalInput(config.creditPriceBrl),
  };
}

export default function ProcessamentoPage({ params }: ProcessamentoPageProps) {
  const router = useRouter();
  const { fazenda, talhao } = use(params);

  const [farm, setFarm] = useState<PrismaFarmRecord | null>(null);
  const [plot, setPlot] = useState<PrismaPlotRecord | null>(null);
  const [subPlots, setSubPlots] = useState<PrismaSubPlotRecord[]>([]);
  const [equations, setEquations] = useState<VolumetricEquation[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [equationsError, setEquationsError] = useState<string | null>(null);

  const [selectedEquationId, setSelectedEquationId] = useState('');
  const [coefficients, setCoefficients] = useState<Coefficients>(EMPTY_COEFFICIENTS);
  const [coefficientErrors, setCoefficientErrors] = useState<
    Partial<Record<CoefficientKey, string>>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<InventoryProcessingResult | null>(null);

  const [carbonEquations, setCarbonEquations] = useState<CarbonEquation[]>([]);
  const [carbonForm, setCarbonForm] = useState<CarbonFormValues>(() =>
    carbonFormFrom(DEFAULT_CARBON_PARAMETERS),
  );
  const [carbonFieldErrors, setCarbonFieldErrors] = useState<
    Partial<Record<CarbonFieldKey, string>>
  >({});
  const [savingCarbonConfig, setSavingCarbonConfig] = useState(false);
  const [carbonConfigMessage, setCarbonConfigMessage] = useState<string | null>(null);
  const [carbonConfigError, setCarbonConfigError] = useState<string | null>(null);

  const [carbonResult, setCarbonResult] = useState<CarbonCalculationResult | null>(null);
  const [includeCarbonInPdf, setIncludeCarbonInPdf] = useState(true);
  const [scenarios, setScenarios] = useState<CarbonScenario[]>([]);
  const [comparison, setComparison] = useState<CarbonScenarioComparison | null>(null);
  const [savingScenario, setSavingScenario] = useState(false);
  const [deletingScenarioId, setDeletingScenarioId] = useState<string | null>(null);
  const [scenarioMessage, setScenarioMessage] = useState<string | null>(null);
  const [scenarioError, setScenarioError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      isCurrentUserAdmin().then(setIsAdmin);

      try {
        const [farmRecord, plotRecord, subPlotRecords] = await Promise.all([
          getFarm(fazenda),
          getPlot(fazenda, talhao),
          getSubPlotsWithTrees(fazenda, talhao),
        ]);
        setFarm(farmRecord);
        setPlot(plotRecord);
        setSubPlots(subPlotRecords);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar o talhão');
      }

      try {
        const active = (await getEquations()).filter((equation) => equation.isActive);
        setEquations(active);
        if (active.length > 0) {
          setSelectedEquationId(active[0].id);
          setCoefficients(coefficientsFrom(active[0]));
        }
      } catch {
        // GET /admin/equations é restrito a admins no back-end
        setEquationsError('Não foi possível carregar as equações ativas.');
      }

      try {
        const [carbEqs, carbCfg, loadedScenarios] = await Promise.all([
          getCarbonEquations(),
          getFarmCarbonConfig(fazenda),
          getCarbonScenarios(fazenda, talhao),
        ]);
        setCarbonEquations(carbEqs.filter((eq) => eq.isActive));
        setCarbonForm(carbonFormFrom(carbCfg));
        setScenarios(loadedScenarios);
      } catch {
        // Falha isolada em carbono não bloqueia o carregamento básico
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [fazenda, talhao]);

  const resumo = summarizeSubPlots(subPlots);
  const allTrees = subPlots.flatMap((subPlot) => subPlot.trees ?? []);
  const treesWithoutHeight = allTrees.filter((tree) => !tree.height).length;
  const measuredTrees = allTrees.filter((tree) =>
    isHeightMeasuredForFit(tree.diameterDapCm, tree.height),
  ).length;
  const selectedEquation = equations.find((equation) => equation.id === selectedEquationId);
  const processingBlocker = getProcessingBlocker(subPlots);
  const isPlotFinished = plot?.status === 'FINISHED';

  const handleSelectEquation = (equationId: string) => {
    const equation = equations.find((item) => item.id === equationId);
    if (!equation) return;
    setSelectedEquationId(equationId);
    setCoefficients(coefficientsFrom(equation));
    setCoefficientErrors({});
  };

  const handleChangeCoefficient = (key: CoefficientKey, value: string) => {
    setCoefficients((current) => ({ ...current, [key]: value }));
    setCoefficientErrors((current) => ({ ...current, [key]: undefined }));
  };

  const buildRequest = (equation: VolumetricEquation): ProcessInventoryDto | null => {
    const usesBeta2 = EQUATION_MODELS[equation.modelType].usesBeta2;
    const keys: CoefficientKey[] = usesBeta2 ? ['beta0', 'beta1', 'beta2'] : ['beta0', 'beta1'];
    const parsed = Object.fromEntries(
      keys.map((key) => [key, parseDecimal(coefficients[key])]),
    ) as Record<CoefficientKey, number>;

    const errors: Partial<Record<CoefficientKey, string>> = {};
    keys.forEach((key) => {
      if (!Number.isFinite(parsed[key])) errors[key] = 'Informe um número válido';
    });
    setCoefficientErrors(errors);
    if (Object.keys(errors).length > 0) return null;

    const unchanged = keys.every((key) => parsed[key] === equation[key]);
    if (unchanged) return { equationId: equation.id };

    // O back recusa beta2 em modelos que não o usam
    return {
      equation: {
        name: `${equation.name} (ajustada)`,
        modelType: equation.modelType,
        beta0: parsed.beta0,
        beta1: parsed.beta1,
        ...(usesBeta2 ? { beta2: parsed.beta2 } : {}),
      },
    };
  };

  const handleCarbonChange = (next: CarbonFormValues) => {
    setCarbonForm(next);
    setCarbonFieldErrors({});
    setCarbonConfigMessage(null);
    setCarbonConfigError(null);
  };

  const handleSaveCarbonConfig = async () => {
    setCarbonConfigMessage(null);
    setCarbonConfigError(null);
    const { dto, errors } = validateCarbonForm(carbonForm);
    setCarbonFieldErrors(errors);
    if (!dto) {
      setCarbonConfigError(Object.values(errors)[0] ?? null);
      return;
    }

    setSavingCarbonConfig(true);
    try {
      const saved = await updateFarmCarbonConfig(fazenda, dto);
      setCarbonForm(carbonFormFrom(saved));
      setCarbonConfigMessage(CARBON_MESSAGES.MSG_C16);
    } catch (err) {
      setCarbonConfigError(
        err instanceof Error ? err.message : 'Não foi possível salvar os parâmetros padrão.',
      );
    } finally {
      setSavingCarbonConfig(false);
    }
  };

  const handleResetCarbonConfig = async () => {
    setCarbonConfigMessage(null);
    setCarbonConfigError(null);
    setCarbonFieldErrors({});
    setSavingCarbonConfig(true);
    try {
      const reset = await resetFarmCarbonConfig(fazenda);
      setCarbonForm(carbonFormFrom(reset));
      setCarbonConfigMessage('Parâmetros restaurados para o padrão IPCC.');
    } catch (err) {
      setCarbonConfigError(
        err instanceof Error ? err.message : 'Não foi possível restaurar os parâmetros padrão.',
      );
    } finally {
      setSavingCarbonConfig(false);
    }
  };

  const handleProcess = async () => {
    if (!selectedEquation || processingBlocker) return;
    const request = buildRequest(selectedEquation);
    const { dto: carbonDto, errors: carbonErrors } = validateCarbonForm(carbonForm);
    setCarbonFieldErrors(carbonErrors);

    if (!carbonDto) {
      setCarbonConfigError(Object.values(carbonErrors)[0] ?? null);
    } else {
      setCarbonConfigError(null);
    }

    if (!request || !carbonDto) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      // As árvores vêm no resultado para o CSV por árvore; carbono calcula integrado na mesma ação
      const [volumeRes, carbRes] = await Promise.all([
        processPlot(fazenda, talhao, { ...request, includeTreesInResult: true }),
        calculatePlotCarbon(fazenda, talhao, { ...request, ...carbonDto }),
      ]);
      setResult(volumeRes);
      setCarbonResult(carbRes);
      // O back finaliza o talhão ao processar
      setPlot((current) => (current ? { ...current, status: 'FINISHED' } : current));
    } catch (err) {
      // Sem conexão, nada mudou no back: o resultado anterior continua na tela
      if (err instanceof NetworkError) {
        setSubmitError('Conexão perdida. Verifique sua internet e tente novamente.');
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Não foi possível processar o talhão');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveScenario = async (name: string, notes: string): Promise<boolean> => {
    if (!selectedEquation) return false;
    const request = buildRequest(selectedEquation);
    const { dto: carbonDto, errors: carbonErrors } = validateCarbonForm(carbonForm);
    setCarbonFieldErrors(carbonErrors);
    if (!request || !carbonDto) {
      setScenarioError(Object.values(carbonErrors)[0] ?? null);
      return false;
    }

    setSavingScenario(true);
    setScenarioError(null);
    setScenarioMessage(null);
    try {
      const created = await createCarbonScenario(fazenda, talhao, {
        name,
        notes: notes || undefined,
        ...request,
        ...carbonDto,
      });
      setScenarios((prev) => [created, ...prev]);
      setScenarioMessage(CARBON_MESSAGES.MSG_C17);
      return true;
    } catch (err) {
      setScenarioError(
        err instanceof Error ? err.message : 'Não foi possível salvar o cenário de carbono.',
      );
      return false;
    } finally {
      setSavingScenario(false);
    }
  };

  const handleDeleteScenario = async (scenarioId: string) => {
    setDeletingScenarioId(scenarioId);
    setScenarioError(null);
    setScenarioMessage(null);
    try {
      await deleteCarbonScenario(scenarioId);
      setScenarios((prev) => prev.filter((item) => item.id !== scenarioId));
      setComparison((prev) =>
        prev && (prev.scenarioA.id === scenarioId || prev.scenarioB.id === scenarioId)
          ? null
          : prev,
      );
      setScenarioMessage(CARBON_MESSAGES.MSG_C18);
    } catch (err) {
      setScenarioError(
        err instanceof Error ? err.message : 'Não foi possível excluir o cenário de carbono.',
      );
    } finally {
      setDeletingScenarioId(null);
    }
  };

  const handleBack = () => router.push(`/platform/fazendas/${fazenda}/${talhao}`);

  return (
    <>
      <div className="min-h-screen bg-[#ECE8DE] print:hidden">
        <Topbar
          title="Processamento"
          description="Equação, coeficientes e metodologia"
          onBack={handleBack}
        />

        <main className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-6 lg:px-6">
          {loading && <p className="text-sm text-verde-eucalipto">Carregando dados...</p>}

          {loadError && (
            <p role="alert" className="text-sm text-coral-flor">
              {loadError}
            </p>
          )}

          {!loading && !loadError && farm && plot && (
            <>
              {processingBlocker ? (
                <div
                  id="processamento-bloqueio"
                  role="alert"
                  className="rounded-xl border border-coral-flor/40 bg-coral-flor/10 px-4 py-3 text-sm text-verde-mata"
                >
                  <p>
                    <strong>
                      {farm.name} · {plot.name}
                    </strong>{' '}
                    tem {resumo.completedParcels} de {resumo.totalParcels} parcelas concluídas.{' '}
                    {processingBlocker}
                  </p>
                </div>
              ) : (
                <div
                  id="processamento-aviso"
                  className="flex items-start gap-3 rounded-xl border border-[#B8D8BE] bg-[#E8F0EA] px-4 py-3 text-sm text-verde-mata"
                >
                  <Check size={18} color="#2C5F2D" className="mt-0.5 shrink-0" />
                  <p>
                    <strong>
                      {farm.name} · {plot.name}
                    </strong>{' '}
                    concluído com {resumo.completedParcels} de {resumo.totalParcels} parcelas e{' '}
                    {resumo.measuredTrees} árvores. Defina as equações para processar.
                  </p>
                </div>
              )}

              {isPlotFinished && !processingBlocker && (
                <div
                  id="processamento-reprocessar"
                  className="rounded-xl border border-[#D7D0C2] bg-white px-4 py-3 text-sm text-verde-mata"
                >
                  <p>
                    Este talhão já foi processado. Processar novamente vai gerar um novo resultado
                    com a equação escolhida.
                  </p>
                </div>
              )}

              <HypsometricStep
                equationModelType={selectedEquation?.modelType}
                measuredTrees={measuredTrees}
                treesWithoutHeight={treesWithoutHeight}
                totalTrees={allTrees.length}
              />

              <VolumetricStep
                equations={equations}
                selectedEquation={selectedEquation}
                coefficients={coefficients}
                coefficientErrors={coefficientErrors}
                canEdit={isAdmin}
                loadError={equationsError}
                onSelectEquation={handleSelectEquation}
                onChangeCoefficient={handleChangeCoefficient}
              />

              <CarbonStepCard
                values={carbonForm}
                carbonEquations={carbonEquations}
                fieldErrors={carbonFieldErrors}
                canEdit={isAdmin}
                savingConfig={savingCarbonConfig}
                configMessage={carbonConfigMessage}
                configError={carbonConfigError}
                onChange={handleCarbonChange}
                onSaveDefault={handleSaveCarbonConfig}
                onResetDefault={handleResetCarbonConfig}
              />

              {submitError && (
                <p role="alert" className="text-sm text-coral-flor">
                  {submitError}
                </p>
              )}

              <div
                id="processamento-acoes"
                className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
              >
                <Button
                  label="Voltar"
                  onClick={handleBack}
                  className="cursor-pointer rounded-xl border-2 border-[#D7D0C2] bg-white px-6 py-3 text-verde-mata shadow-none hover:bg-[#F5F2EC]"
                />
                <Button
                  label={submitting ? 'Processando...' : 'Processar dados'}
                  onClick={handleProcess}
                  disabled={submitting || !selectedEquation || Boolean(processingBlocker)}
                  className="cursor-pointer rounded-xl bg-verde-mata px-6 py-3 text-white hover:bg-verde-mata/90"
                />
              </div>

              {result && (
                <>
                  <ProcessingSummaryCard result={result} />
                  <ProcessingExportActions
                    result={result}
                    carbonResult={carbonResult}
                    carbonComparison={comparison}
                    includeCarbonInPdf={includeCarbonInPdf}
                    onToggleIncludeCarbonInPdf={setIncludeCarbonInPdf}
                  />
                </>
              )}

              <CarbonResultSection
                result={carbonResult}
                scenarios={scenarios}
                comparison={comparison}
                savingScenario={savingScenario}
                deletingScenarioId={deletingScenarioId}
                scenarioMessage={scenarioMessage}
                scenarioError={scenarioError}
                onSaveScenario={handleSaveScenario}
                onDeleteScenario={handleDeleteScenario}
                onCompareScenarios={setComparison}
              />

              {result && <ProcessingResultDetails result={result} />}
            </>
          )}
        </main>
      </div>

      {/* Documento só para impressão: a tela acima fica oculta ao exportar o PDF */}
      {result && farm && (
        <ProcessingPrintReport
          result={result}
          farmName={farm.name}
          carbonResult={includeCarbonInPdf ? carbonResult : null}
          carbonComparison={includeCarbonInPdf ? comparison : null}
        />
      )}
    </>
  );
}
