import Button from '@/components/core/Button';
import { Input } from '@/components/core/Input';
import { Select } from '@/components/core/Select';
import {
  CARBON_EQUATION_MODELS,
  CARBON_MESSAGES,
  CARBON_SPECIES_PRESETS,
  CarbonCalculationMethod,
  CarbonEquation,
  CarbonSpeciesPreset,
  UpdateCarbonConfigDto,
} from '@/types/carbon';
import { coefficientInputClass, ProcessingStepCard } from './ProcessingStepCard';

export interface CarbonFormValues {
  calculationMethod: CarbonCalculationMethod;
  carbonEquationId: string;
  speciesPreset: CarbonSpeciesPreset;
  woodDensityTM3: string;
  biomassExpansionFactor: string;
  rootToShootRatio: string;
  carbonFraction: string;
  excludeDeadAndFailed: boolean;
  bufferPercent: string;
  creditPriceBrl: string;
}

export type CarbonFieldKey =
  | 'woodDensityTM3'
  | 'biomassExpansionFactor'
  | 'rootToShootRatio'
  | 'carbonFraction'
  | 'bufferPercent'
  | 'creditPriceBrl'
  | 'carbonEquationId';

export function toDecimalInput(value: number | null | undefined): string {
  return value == null ? '' : String(value).replace('.', ',');
}

export function parseDecimalInput(value: string): number {
  const normalized = value.trim().replace(',', '.');
  return normalized === '' ? NaN : Number(normalized);
}

export function validateCarbonForm(values: CarbonFormValues): {
  dto: UpdateCarbonConfigDto | null;
  errors: Partial<Record<CarbonFieldKey, string>>;
} {
  const errors: Partial<Record<CarbonFieldKey, string>> = {};

  const woodDensityTM3 = parseDecimalInput(values.woodDensityTM3);
  const biomassExpansionFactor = parseDecimalInput(values.biomassExpansionFactor);
  const rootToShootRatio = parseDecimalInput(values.rootToShootRatio);
  const carbonFraction = parseDecimalInput(values.carbonFraction);
  const bufferPercent = parseDecimalInput(values.bufferPercent);
  const creditPriceBrl = parseDecimalInput(values.creditPriceBrl);

  if (!Number.isFinite(woodDensityTM3) || woodDensityTM3 < 0.1 || woodDensityTM3 > 1.5) {
    errors.woodDensityTM3 = CARBON_MESSAGES.MSG_C01;
  }
  if (
    !Number.isFinite(biomassExpansionFactor) ||
    biomassExpansionFactor < 1.0 ||
    biomassExpansionFactor > 3.0
  ) {
    errors.biomassExpansionFactor = CARBON_MESSAGES.MSG_C02;
  }
  if (!Number.isFinite(rootToShootRatio) || rootToShootRatio < 0.0 || rootToShootRatio > 1.0) {
    errors.rootToShootRatio = CARBON_MESSAGES.MSG_C03;
  }
  if (!Number.isFinite(carbonFraction) || carbonFraction < 0.3 || carbonFraction > 0.6) {
    errors.carbonFraction = CARBON_MESSAGES.MSG_C04;
  }
  if (!Number.isFinite(bufferPercent) || bufferPercent < 0 || bufferPercent > 50) {
    errors.bufferPercent = CARBON_MESSAGES.MSG_C05;
  }
  if (!Number.isFinite(creditPriceBrl) || creditPriceBrl <= 0) {
    errors.creditPriceBrl = CARBON_MESSAGES.MSG_C06;
  }

  if (values.calculationMethod === 'DIRECT_ALLOMETRIC' && !values.carbonEquationId) {
    errors.carbonEquationId =
      'Selecione uma equação de biomassa e carbono ativa para o método alométrico direto.';
  }

  if (Object.keys(errors).length > 0) {
    return { dto: null, errors };
  }

  return {
    errors: {},
    dto: {
      calculationMethod: values.calculationMethod,
      ...(values.calculationMethod === 'DIRECT_ALLOMETRIC'
        ? { carbonEquationId: values.carbonEquationId }
        : { carbonEquationId: null }),
      speciesPreset: values.speciesPreset,
      woodDensityTM3,
      biomassExpansionFactor,
      rootToShootRatio,
      carbonFraction,
      excludeDeadAndFailed: values.excludeDeadAndFailed,
      bufferPercent,
      creditPriceBrl,
    },
  };
}

export interface CarbonStepCardProps {
  values: CarbonFormValues;
  carbonEquations: CarbonEquation[];
  fieldErrors: Partial<Record<CarbonFieldKey, string>>;
  canEdit: boolean;
  savingConfig: boolean;
  configMessage: string | null;
  configError: string | null;
  onChange: (next: CarbonFormValues) => void;
  onSaveDefault: () => void;
  onResetDefault: () => void;
}

const methodOptions = [
  { value: 'VOLUME_IPCC', label: 'Indireto via volume (IPCC)' },
  { value: 'DIRECT_ALLOMETRIC', label: 'Equação alométrica direta' },
];

const presetOptions = (Object.keys(CARBON_SPECIES_PRESETS) as CarbonSpeciesPreset[]).map((key) => ({
  value: key,
  label: CARBON_SPECIES_PRESETS[key].label,
}));

export function CarbonStepCard({
  values,
  carbonEquations,
  fieldErrors,
  canEdit,
  savingConfig,
  configMessage,
  configError,
  onChange,
  onSaveDefault,
  onResetDefault,
}: CarbonStepCardProps) {
  const selectedCarbonEq = carbonEquations.find((eq) => eq.id === values.carbonEquationId);
  const eqOptions =
    carbonEquations.length > 0
      ? carbonEquations.map((eq) => ({ value: eq.id, label: eq.name }))
      : [{ value: '', label: 'Nenhuma equação de carbono ativa' }];

  const handlePresetChange = (preset: CarbonSpeciesPreset) => {
    const p = CARBON_SPECIES_PRESETS[preset];
    onChange({
      ...values,
      speciesPreset: preset,
      ...(preset !== 'CUSTOM'
        ? {
            woodDensityTM3: toDecimalInput(p.woodDensityTM3),
            biomassExpansionFactor: toDecimalInput(p.biomassExpansionFactor),
            rootToShootRatio: toDecimalInput(p.rootToShootRatio),
            carbonFraction: toDecimalInput(p.carbonFraction),
          }
        : {}),
    });
  };

  const updateBiometric = (patch: Partial<CarbonFormValues>) => {
    onChange({
      ...values,
      ...patch,
      speciesPreset: 'CUSTOM',
    });
  };

  return (
    <ProcessingStepCard
      id="processamento-carbono"
      step={3}
      title="Estoque de carbono e créditos (tCO₂e)"
      description="Converte o inventário de eucaliptos (com alturas medidas ou estimadas pela etapa 1) em biomassa, estoque de carbono, tCO₂e e estimativa financeira de créditos."
      badge="IPCC · tCO₂e"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Select
          id="carbono-metodo"
          label="Método de cálculo de biomassa"
          options={methodOptions}
          value={values.calculationMethod}
          disabled={!canEdit}
          onChange={(e) => {
            const nextMethod = e.target.value as CarbonCalculationMethod;
            onChange({
              ...values,
              calculationMethod: nextMethod,
              carbonEquationId:
                nextMethod === 'DIRECT_ALLOMETRIC'
                  ? values.carbonEquationId || carbonEquations[0]?.id || ''
                  : '',
            });
          }}
        />

        <Select
          id="carbono-preset"
          label="Preset de espécie"
          options={presetOptions}
          value={values.speciesPreset}
          disabled={!canEdit}
          onChange={(e) => handlePresetChange(e.target.value as CarbonSpeciesPreset)}
        />
      </div>

      {values.calculationMethod === 'DIRECT_ALLOMETRIC' && (
        <Select
          id="carbono-equacao"
          label="Equação de biomassa e carbono"
          options={eqOptions}
          value={values.carbonEquationId}
          disabled={!canEdit || carbonEquations.length === 0}
          error={fieldErrors.carbonEquationId}
          helperText="Equações cadastradas pelo administrador em Administração › Equações."
          onChange={(e) => onChange({ ...values, carbonEquationId: e.target.value })}
        />
      )}

      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 rounded-xl bg-[#F5F2EC] px-4 py-3">
        <span className="text-xs font-bold uppercase tracking-widest text-[#6D786E]">Fórmula</span>
        <span className="font-newsreader text-lg font-semibold text-verde-mata">
          {values.calculationMethod === 'DIRECT_ALLOMETRIC' && selectedCarbonEq
            ? `${CARBON_EQUATION_MODELS[selectedCarbonEq.modelType]?.formula ?? ''} · CO₂e = AGB · (1 + R) · CF · (44/12)`
            : 'CO₂e = V · Db · BEF · (1 + R) · CF · (44/12)'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        <Input
          id="carbono-densidade"
          label="Densidade básica (t/m³)"
          inputMode="decimal"
          readOnly={!canEdit}
          value={values.woodDensityTM3}
          error={fieldErrors.woodDensityTM3}
          onChange={(e) => updateBiometric({ woodDensityTM3: e.target.value })}
          className={coefficientInputClass}
        />
        <Input
          id="carbono-bef"
          label="Fator de expansão de biomassa (BEF)"
          inputMode="decimal"
          readOnly={!canEdit}
          value={values.biomassExpansionFactor}
          error={fieldErrors.biomassExpansionFactor}
          onChange={(e) => updateBiometric({ biomassExpansionFactor: e.target.value })}
          className={coefficientInputClass}
        />
        <Input
          id="carbono-raiz"
          label="Razão raiz/parte aérea (R)"
          inputMode="decimal"
          readOnly={!canEdit}
          value={values.rootToShootRatio}
          error={fieldErrors.rootToShootRatio}
          onChange={(e) => updateBiometric({ rootToShootRatio: e.target.value })}
          className={coefficientInputClass}
        />
        <Input
          id="carbono-cf"
          label="Fração de carbono (CF)"
          inputMode="decimal"
          readOnly={!canEdit}
          value={values.carbonFraction}
          error={fieldErrors.carbonFraction}
          onChange={(e) => updateBiometric({ carbonFraction: e.target.value })}
          className={coefficientInputClass}
        />
        <Input
          id="carbono-buffer"
          label="Reserva técnica / Buffer (%)"
          inputMode="decimal"
          readOnly={!canEdit}
          value={values.bufferPercent}
          error={fieldErrors.bufferPercent}
          onChange={(e) => onChange({ ...values, bufferPercent: e.target.value })}
          className={coefficientInputClass}
        />
        <Input
          id="carbono-preco"
          label="Preço unitário do crédito (R$/tCO₂e)"
          inputMode="decimal"
          readOnly={!canEdit}
          value={values.creditPriceBrl}
          error={fieldErrors.creditPriceBrl}
          onChange={(e) => onChange({ ...values, creditPriceBrl: e.target.value })}
          className={coefficientInputClass}
        />
      </div>

      <label
        htmlFor="carbono-excluir-mortas"
        className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-verde-mata"
      >
        <input
          id="carbono-excluir-mortas"
          type="checkbox"
          checked={values.excludeDeadAndFailed}
          disabled={!canEdit}
          onChange={(e) => onChange({ ...values, excludeDeadAndFailed: e.target.checked })}
          className="h-4 w-4 accent-verde-mata"
        />
        <span>Desconsiderar árvores mortas e falhas no estoque de carbono vivo</span>
      </label>

      {configError && (
        <p role="alert" className="text-sm font-medium text-coral-flor">
          {configError}
        </p>
      )}

      {configMessage && (
        <p
          role="status"
          className="rounded-xl bg-[#E8F0EA] px-4 py-2.5 text-sm font-medium text-verde-mata"
        >
          {configMessage}
        </p>
      )}

      {canEdit && (
        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button
            type="button"
            label="Restaurar padrão IPCC"
            onClick={onResetDefault}
            disabled={savingConfig}
            className="cursor-pointer rounded-xl border-2 border-[#D7D0C2] bg-white px-4 py-2 text-xs font-bold text-verde-mata shadow-none hover:bg-[#F5F2EC]"
          />
          <Button
            type="button"
            label={savingConfig ? 'Salvando parâmetros...' : 'Salvar parâmetros padrão da fazenda'}
            onClick={onSaveDefault}
            disabled={savingConfig}
            className="cursor-pointer rounded-xl border-2 border-verde-mata bg-white px-4 py-2 text-xs font-bold text-verde-mata shadow-none hover:bg-[#E8F0EA]"
          />
        </div>
      )}
    </ProcessingStepCard>
  );
}
