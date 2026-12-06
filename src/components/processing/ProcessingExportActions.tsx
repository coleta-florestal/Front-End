'use client';

import { useState } from 'react';
import Button from '@/components/core/Button';
import { ExportFormat, ExportReportModal } from '@/components/modal/ExportReportModal';
import { QUALIDADE_LABELS } from '@/components/trees/TreeForm';
import { buildCarbonCsv, carbonCsvFileName } from '@/lib/carbonCsv';
import { buildProcessingCsv, csvFileName, downloadCsv, slugify } from '@/lib/processingCsv';
import { CarbonCalculationResult, CarbonScenarioComparison } from '@/types/carbon';
import { TreeQuality } from '@/types/farm';
import { InventoryProcessingResult } from '@/types/processing';

export interface ProcessingExportActionsProps {
  result: InventoryProcessingResult;
  carbonResult?: CarbonCalculationResult | null;
  carbonComparison?: CarbonScenarioComparison | null;
  includeCarbonInPdf?: boolean;
  onToggleIncludeCarbonInPdf?: (include: boolean) => void;
}

type ExportFormatValue = 'pdf' | 'csv' | 'carbon-csv';

const BASE_FORMATS: ExportFormat<ExportFormatValue>[] = [
  { value: 'pdf', label: 'PDF' },
  { value: 'csv', label: 'CSV (parcelas, árvores e estatísticas)' },
];

const qualityLabel = (quality: string) => QUALIDADE_LABELS[quality as TreeQuality] ?? quality;

export function ProcessingExportActions({
  result,
  carbonResult = null,
  carbonComparison = null,
  includeCarbonInPdf = true,
  onToggleIncludeCarbonInPdf,
}: ProcessingExportActionsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const formats: ExportFormat<ExportFormatValue>[] = carbonResult
    ? [
        ...BASE_FORMATS,
        { value: 'carbon-csv', label: 'CSV de Carbono (biomassa, tCO₂e e créditos)' },
      ]
    : BASE_FORMATS;

  // O navegador sugere o document.title como nome do arquivo ao salvar em PDF
  const handleExportPdf = () => {
    const previousTitle = document.title;
    const day = result.context.processedAt.slice(0, 10);
    document.title = `relatorio-${slugify(result.context.plotName) || 'talhao'}-${day}`;
    window.print();
    document.title = previousTitle;
  };

  const handleExport = (format: ExportFormatValue) => {
    if (format === 'pdf') return handleExportPdf();
    if (format === 'carbon-csv' && carbonResult) {
      return downloadCsv(
        carbonCsvFileName(carbonResult),
        buildCarbonCsv(carbonResult, carbonComparison),
      );
    }
    downloadCsv(csvFileName(result), buildProcessingCsv(result, qualityLabel));
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button
        label="Exportar relatório"
        onClick={() => setIsModalOpen(true)}
        className="cursor-pointer rounded-xl bg-verde-mata px-6 py-3 text-white hover:bg-verde-mata/90"
      />
      <ExportReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        formats={formats}
        onExport={handleExport}
        renderExtra={(selectedFormat) =>
          selectedFormat === 'pdf' && carbonResult && onToggleIncludeCarbonInPdf ? (
            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-[#D7D0C2] bg-white px-4 py-3 text-sm text-verde-mata">
              <input
                type="checkbox"
                checked={includeCarbonInPdf}
                onChange={(event) => onToggleIncludeCarbonInPdf(event.target.checked)}
                className="h-4 w-4 accent-verde-mata"
              />
              Incluir seção complementar de Estoque de Carbono e Créditos (tCO₂e) no PDF
            </label>
          ) : null
        }
      />
    </div>
  );
}
