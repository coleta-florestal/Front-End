import { slugify } from '@/lib/processingCsv';
import {
  CARBON_SPECIES_PRESETS,
  CarbonCalculationResult,
  CarbonScenarioComparison,
} from '@/types/carbon';

type Cell = string | number | boolean | null | undefined;

const SEPARATOR = ';';
const BOM = '\uFEFF';
const FORMULA_START = /^[=+\-@]/;

function formatCell(value: Cell): string {
  if (value == null) return '';
  if (typeof value === 'number') {
    return value.toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: 4 });
  }
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';

  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const line = (row: Cell[]) => row.map(formatCell).join(SEPARATOR);

interface CsvSection {
  title: string;
  header: string[];
  rows: Cell[][];
}

function toSectionsCsv(sections: CsvSection[]): string {
  const blocks = sections.map((section) =>
    [line([section.title]), line(section.header), ...section.rows.map(line)].join('\r\n'),
  );
  return BOM + blocks.join('\r\n\r\n');
}

export function buildCarbonCsv(
  result: CarbonCalculationResult,
  comparison?: CarbonScenarioComparison | null,
): string {
  const { context, totals, heightSummary, subPlots } = result;
  const p = context.parameters;

  const sections: CsvSection[] = [
    {
      title: 'Identificação e Parâmetros de Carbono',
      header: ['Campo', 'Valor'],
      rows: [
        ['Fazenda', context.farmName],
        ['Talhão', context.plotName],
        ['Área do talhão (ha)', context.plotAreaHa],
        [
          'Método de cálculo',
          p.calculationMethod === 'DIRECT_ALLOMETRIC'
            ? `Equação alométrica direta (${p.carbonEquationName ?? '—'})`
            : 'Indireto via volume (IPCC)',
        ],
        ['Equação volumétrica', context.volumetricEquationName],
        ['Espécie / Preset', CARBON_SPECIES_PRESETS[p.speciesPreset]?.label ?? p.speciesPreset],
        ['Densidade básica (t/m³)', p.woodDensityTM3],
        ['Fator de expansão de biomassa (BEF)', p.biomassExpansionFactor],
        ['Razão raiz/parte aérea (R)', p.rootToShootRatio],
        ['Fração de carbono (CF)', p.carbonFraction],
        ['Desconsiderar árvores mortas e falhas', p.excludeDeadAndFailed],
        ['Reserva técnica / Buffer (%)', p.bufferPercent],
        ['Preço unitário do crédito (R$/tCO2e)', p.creditPriceBrl],
      ],
    },
    {
      title: 'Resumo Consolidado de Carbono e Créditos',
      header: ['Indicador', 'Valor'],
      rows: [
        ['Árvores elegíveis', totals.eligibleTrees],
        ['Árvores mortas/falhas desconsideradas', totals.excludedDeadOrFailedTrees],
        ['Alturas medidas', heightSummary.measured],
        ['Alturas estimadas (Näslund)', heightSummary.estimated],
        ['Biomassa total estimada (t)', totals.estimatedTotalBiomassT],
        ['Estoque de carbono estimado (tC)', totals.estimatedTotalCarbonTC],
        ['Sequestro equivalente estimado (tCO2e)', totals.estimatedTotalCo2eT],
        ['Sequestro médio por hectare (tCO2e/ha)', totals.meanCo2EquivalentPerHaT],
        ['Créditos de carbono elegíveis (tCO2e)', totals.eligibleCreditsTco2e],
        ['Receita estimada (R$)', totals.estimatedRevenueBrl],
      ],
    },
    {
      title: 'Carbono por Parcela',
      header: [
        'Parcela',
        'Área (m²)',
        'Árvores elegíveis',
        'Alturas estimadas',
        'Volume (m³)',
        'Biomassa aérea (t)',
        'Biomassa subterrânea (t)',
        'Carbono (tC)',
        'CO2e (tCO2e)',
        'CO2e/ha (tCO2e/ha)',
        'Créditos/ha (tCO2e/ha)',
      ],
      rows: subPlots.map((sp) => [
        sp.name,
        sp.areaM2,
        sp.eligibleTrees,
        sp.estimatedHeights,
        sp.volumeM3,
        sp.abovegroundBiomassT,
        sp.belowgroundBiomassT,
        sp.carbonStockTC,
        sp.co2EquivalentT,
        sp.co2EquivalentPerHaT,
        sp.eligibleCreditsPerHa,
      ]),
    },
  ];

  if (comparison) {
    const { scenarioA: a, scenarioB: b } = comparison;
    const pct = (va: number, vb: number) => (va !== 0 ? ((vb - va) / va) * 100 : 0);

    sections.push({
      title: `Comparação de Cenários (${a.name} vs ${b.name})`,
      header: ['Indicador', a.name, b.name, 'Diferença (B - A)', 'Variação (%)'],
      rows: [
        [
          'Biomassa total (t)',
          a.totalBiomassT,
          b.totalBiomassT,
          b.totalBiomassT - a.totalBiomassT,
          pct(a.totalBiomassT, b.totalBiomassT),
        ],
        [
          'Estoque de carbono (tC)',
          a.carbonStockTC,
          b.carbonStockTC,
          b.carbonStockTC - a.carbonStockTC,
          pct(a.carbonStockTC, b.carbonStockTC),
        ],
        [
          'Sequestro equivalente (tCO2e)',
          a.co2EquivalentT,
          b.co2EquivalentT,
          b.co2EquivalentT - a.co2EquivalentT,
          pct(a.co2EquivalentT, b.co2EquivalentT),
        ],
        [
          'Créditos elegíveis (tCO2e)',
          a.eligibleCreditsTco2e,
          b.eligibleCreditsTco2e,
          b.eligibleCreditsTco2e - a.eligibleCreditsTco2e,
          pct(a.eligibleCreditsTco2e, b.eligibleCreditsTco2e),
        ],
        [
          'Receita estimada (R$)',
          a.estimatedRevenueBrl,
          b.estimatedRevenueBrl,
          b.estimatedRevenueBrl - a.estimatedRevenueBrl,
          pct(a.estimatedRevenueBrl, b.estimatedRevenueBrl),
        ],
      ],
    });
  }

  return toSectionsCsv(sections);
}

export function carbonCsvFileName(result: CarbonCalculationResult): string {
  const day = result.context.calculatedAt.slice(0, 10);
  return `carbono-${slugify(result.context.plotName) || 'talhao'}-${day}.csv`;
}
