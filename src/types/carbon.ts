import { EquationType } from './equation';
import { HeightSummary } from './processing';

export type CarbonEquationModelType =
  'BIOMASS_SCHUMACHER_HALL' | 'BIOMASS_SPURR' | 'BIOMASS_CHAVE_2014';

export type CarbonCalculationMethod = 'VOLUME_IPCC' | 'DIRECT_ALLOMETRIC';

export type CarbonSpeciesPreset =
  'EUCALYPTUS_IPCC' | 'EUCALYPTUS_GRANDIS' | 'EUCALYPTUS_UROPHYLLA' | 'CUSTOM';

export const CARBON_MESSAGES = {
  MSG_C01: 'A densidade básica da madeira deve estar entre 0,10 e 1,50 t/m³.',
  MSG_C02: 'O fator de expansão de biomassa (BEF) deve estar entre 1,00 e 3,00.',
  MSG_C03: 'A razão raiz/parte aérea (R) deve estar entre 0,00 e 1,00.',
  MSG_C04: 'A fração de carbono deve estar entre 0,30 e 0,60.',
  MSG_C05: 'A reserva técnica (buffer) deve estar entre 0% e 50%.',
  MSG_C06: 'O preço unitário do crédito de carbono deve ser maior que zero.',
  MSG_C07: 'Informe o nome da equação de biomassa e carbono.',
  MSG_C08: 'O modelo Schumacher & Hall (Biomassa) exige o coeficiente β₂.',
  MSG_C09: 'Informe um nome para o cenário de carbono.',
  MSG_C10: 'Já existe um cenário salvo com este nome neste talhão.',
  MSG_C11: 'Selecione dois cenários diferentes para comparar.',
  MSG_C12: 'Salve ao menos dois cenários neste talhão para habilitar a comparação.',
  MSG_C13: 'Nenhuma parcela concluída para estimativa de carbono nesta fazenda.',
  MSG_C14: 'Não foi possível carregar os indicadores de carbono desta fazenda.',
  MSG_C15: 'Apenas administradores podem gerenciar equações e parâmetros padrão de carbono.',
  MSG_C16: 'Parâmetros padrão de carbono salvos com sucesso.',
  MSG_C17: 'Cenário de carbono salvo com sucesso.',
  MSG_C18: 'Cenário de carbono excluído com sucesso.',
  MSG_C19: 'Equação de biomassa e carbono cadastrada com sucesso.',
  MSG_C20: 'Equação de biomassa e carbono removida com sucesso.',
} as const;

export const CARBON_EQUATION_MODELS: Record<
  CarbonEquationModelType,
  { label: string; formula: string; usesBeta2: boolean; usesDefaults: boolean }
> = {
  BIOMASS_SCHUMACHER_HALL: {
    label: 'Schumacher & Hall (Biomassa)',
    formula: 'ln(AGB) = β₀ + β₁ · ln(DAP) + β₂ · ln(H)',
    usesBeta2: true,
    usesDefaults: false,
  },
  BIOMASS_SPURR: {
    label: 'Spurr (Biomassa)',
    formula: 'AGB = β₀ + β₁ · DAP² · H',
    usesBeta2: false,
    usesDefaults: false,
  },
  BIOMASS_CHAVE_2014: {
    label: 'Chave et al. (2014)',
    formula: 'AGB = β₀ · (Db · DAP² · H)^β₁',
    usesBeta2: false,
    usesDefaults: true,
  },
};

export const CARBON_SPECIES_PRESETS: Record<
  CarbonSpeciesPreset,
  {
    label: string;
    woodDensityTM3: number;
    biomassExpansionFactor: number;
    rootToShootRatio: number;
    carbonFraction: number;
  }
> = {
  EUCALYPTUS_IPCC: {
    label: 'Eucalyptus spp. (Padrão IPCC)',
    woodDensityTM3: 0.5,
    biomassExpansionFactor: 1.2,
    rootToShootRatio: 0.24,
    carbonFraction: 0.47,
  },
  EUCALYPTUS_GRANDIS: {
    label: 'Eucalyptus grandis',
    woodDensityTM3: 0.48,
    biomassExpansionFactor: 1.22,
    rootToShootRatio: 0.24,
    carbonFraction: 0.47,
  },
  EUCALYPTUS_UROPHYLLA: {
    label: 'Eucalyptus urophylla',
    woodDensityTM3: 0.55,
    biomassExpansionFactor: 1.18,
    rootToShootRatio: 0.22,
    carbonFraction: 0.47,
  },
  CUSTOM: {
    label: 'Personalizado',
    woodDensityTM3: 0.5,
    biomassExpansionFactor: 1.2,
    rootToShootRatio: 0.24,
    carbonFraction: 0.47,
  },
};

export interface CarbonEquation {
  id: string;
  name: string;
  modelType: CarbonEquationModelType;
  beta0?: number | null;
  beta1?: number | null;
  beta2?: number | null;
  r2?: number | null;
  syx?: number | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCarbonEquationDto {
  name: string;
  modelType: CarbonEquationModelType;
  beta0?: number | null;
  beta1?: number | null;
  beta2?: number | null;
  r2?: number | null;
  syx?: number | null;
}

export interface CarbonParameters {
  calculationMethod: CarbonCalculationMethod;
  carbonEquationId: string | null;
  carbonEquationName: string | null;
  carbonEquationModelType: CarbonEquationModelType | null;
  speciesPreset: CarbonSpeciesPreset;
  woodDensityTM3: number;
  biomassExpansionFactor: number;
  rootToShootRatio: number;
  carbonFraction: number;
  excludeDeadAndFailed: boolean;
  bufferPercent: number;
  creditPriceBrl: number;
}

export const DEFAULT_CARBON_PARAMETERS: CarbonParameters = {
  calculationMethod: 'VOLUME_IPCC',
  carbonEquationId: null,
  carbonEquationName: null,
  carbonEquationModelType: null,
  speciesPreset: 'EUCALYPTUS_IPCC',
  woodDensityTM3: 0.5,
  biomassExpansionFactor: 1.2,
  rootToShootRatio: 0.24,
  carbonFraction: 0.47,
  excludeDeadAndFailed: true,
  bufferPercent: 20,
  creditPriceBrl: 50,
};

export interface UpdateCarbonConfigDto {
  calculationMethod?: CarbonCalculationMethod;
  carbonEquationId?: string | null;
  speciesPreset?: CarbonSpeciesPreset;
  woodDensityTM3?: number;
  biomassExpansionFactor?: number;
  rootToShootRatio?: number;
  carbonFraction?: number;
  excludeDeadAndFailed?: boolean;
  bufferPercent?: number;
  creditPriceBrl?: number;
}

export interface CalculateCarbonDto extends UpdateCarbonConfigDto {
  equationId?: string;
  equation?: {
    name?: string;
    modelType: EquationType;
    beta0: number;
    beta1: number;
    beta2?: number | null;
  };
}

export interface CreateCarbonScenarioDto extends CalculateCarbonDto {
  name: string;
  notes?: string;
}

export interface CarbonSubPlotResult {
  id?: string;
  name: string;
  areaM2: number;
  totalTrees: number;
  eligibleTrees: number;
  excludedTrees: number;
  estimatedHeights: number;
  volumeM3: number;
  abovegroundBiomassT: number;
  belowgroundBiomassT: number;
  totalBiomassT: number;
  carbonStockTC: number;
  co2EquivalentT: number;
  biomassPerHaT: number;
  carbonPerHaTC: number;
  co2EquivalentPerHaT: number;
  eligibleCreditsPerHa: number;
}

export interface CarbonCalculationTotals {
  totalSubPlotsSampled: number;
  totalTrees: number;
  eligibleTrees: number;
  excludedDeadOrFailedTrees: number;
  invalidTrees: number;
  sampleVolumeM3: number;
  sampleAbovegroundBiomassT: number;
  sampleBelowgroundBiomassT: number;
  sampleTotalBiomassT: number;
  sampleCarbonStockTC: number;
  sampleCo2EquivalentT: number;
  meanBiomassPerHaT: number;
  meanCarbonPerHaTC: number;
  meanCo2EquivalentPerHaT: number;
  estimatedTotalBiomassT: number | null;
  estimatedTotalAbovegroundBiomassT: number | null;
  estimatedTotalBelowgroundBiomassT: number | null;
  estimatedTotalCarbonTC: number | null;
  estimatedTotalCo2eT: number | null;
  eligibleCreditsTco2e: number | null;
  estimatedRevenueBrl: number | null;
}

export interface CarbonCalculationResult {
  context: {
    farmId: string;
    farmName: string;
    plotId: string;
    plotName: string;
    plotAreaHa: number | null;
    volumetricEquationName: string;
    parameters: CarbonParameters;
    calculatedAt: string;
  };
  heightSummary: HeightSummary;
  hypsometricWarnings: string[];
  totals: CarbonCalculationTotals;
  subPlots: CarbonSubPlotResult[];
}

export interface CarbonScenario {
  id: string;
  name: string;
  notes?: string | null;
  farmId: string;
  plotId: string;
  calculationMethod: CarbonCalculationMethod;
  carbonEquationName?: string | null;
  volumetricEquationName?: string | null;
  speciesPreset: CarbonSpeciesPreset;
  woodDensityTM3: number;
  biomassExpansionFactor: number;
  rootToShootRatio: number;
  carbonFraction: number;
  excludeDeadAndFailed: boolean;
  bufferPercent: number;
  creditPriceBrl: number;
  eligibleTrees: number;
  totalTrees: number;
  excludedTrees: number;
  measuredHeights: number;
  estimatedHeights: number;
  missingHeights: number;
  totalVolumeM3: number;
  abovegroundBiomassT: number;
  belowgroundBiomassT: number;
  totalBiomassT: number;
  carbonStockTC: number;
  co2EquivalentT: number;
  co2EquivalentPerHa: number;
  eligibleCreditsTco2e: number;
  estimatedRevenueBrl: number;
  createdAt: string;
}

export interface CarbonScenarioComparison {
  scenarioA: CarbonScenario;
  scenarioB: CarbonScenario;
}

export interface PlotCarbonDashboardItem {
  plotId: string;
  plotName: string;
  areaHa: number;
  carbonStockTC: number | null;
  co2EquivalentT: number | null;
  eligibleCreditsTco2e: number | null;
  estimatedRevenueBrl: number | null;
  error: string | null;
}

export interface FarmCarbonDashboardSummary {
  totalPlots: number;
  plotsWithCarbon: number;
  isCarbonTotalPartial: boolean;
  totalBiomassT: number;
  totalCarbonStockTC: number;
  totalCo2EquivalentT: number;
  meanCo2EquivalentPerHa: number;
  totalEligibleCreditsTco2e: number;
  totalEstimatedRevenueBrl: number;
  config: CarbonParameters;
  byPlot: PlotCarbonDashboardItem[];
}

export function formatCurrencyBrl(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
