'use client';

import { useState } from 'react';
import Button from '@/components/core/Button';
import { Input } from '@/components/core/Input';
import {
  CARBON_EQUATION_MODELS,
  CARBON_MESSAGES,
  CarbonEquation,
  CarbonEquationModelType,
  CreateCarbonEquationDto,
} from '@/types/carbon';

interface CarbonEquationModalProps {
  onClose: () => void;
  onSave: (data: CreateCarbonEquationDto) => void;
  editingEquation: CarbonEquation | null;
  isLoading?: boolean;
  error?: string | null;
}

const toText = (value?: number | null) => (value == null ? '' : String(value).replace('.', ','));

const parseCoef = (value: string): number | null => {
  const text = value.trim().replace(',', '.');
  if (text === '') return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
};

export default function CarbonEquationModal({
  onClose,
  onSave,
  editingEquation,
  isLoading = false,
  error = null,
}: CarbonEquationModalProps) {
  const [name, setName] = useState(editingEquation?.name ?? '');
  const [modelType, setModelType] = useState<CarbonEquationModelType>(
    editingEquation?.modelType ?? 'BIOMASS_SCHUMACHER_HALL',
  );
  const [b0, setB0] = useState(toText(editingEquation?.beta0));
  const [b1, setB1] = useState(toText(editingEquation?.beta1));
  const [b2, setB2] = useState(toText(editingEquation?.beta2));
  const [localError, setLocalError] = useState<string | null>(null);

  const model = CARBON_EQUATION_MODELS[modelType];

  const handleModelChange = (nextModel: CarbonEquationModelType) => {
    setModelType(nextModel);
    setLocalError(null);
    if (nextModel === 'BIOMASS_CHAVE_2014' && !editingEquation) {
      setB0('0,0673');
      setB1('0,976');
      setB2('');
    }
  };

  const handleSave = () => {
    setLocalError(null);

    if (!name.trim()) {
      setLocalError(CARBON_MESSAGES.MSG_C07);
      return;
    }

    const beta0 = parseCoef(b0);
    const beta1 = parseCoef(b1);
    const beta2 = parseCoef(b2);

    if (modelType === 'BIOMASS_CHAVE_2014') {
      onSave({
        name: name.trim(),
        modelType,
        beta0: beta0 ?? 0.0673,
        beta1: beta1 ?? 0.976,
      });
      return;
    }

    if (beta0 === null || beta1 === null) {
      setLocalError('Informe coeficientes numéricos válidos para β₀ e β₁.');
      return;
    }

    if (model.usesBeta2 && beta2 === null) {
      setLocalError(CARBON_MESSAGES.MSG_C08);
      return;
    }

    onSave({
      name: name.trim(),
      modelType,
      beta0,
      beta1,
      ...(model.usesBeta2 && beta2 !== null ? { beta2 } : {}),
    });
  };

  const displayError = localError ?? error;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="carbon-eq-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#FAF8F3] p-8 shadow-xl">
        <header className="mb-6">
          <h2 id="carbon-eq-modal-title" className="font-serif text-2xl font-bold text-verde-mata">
            {editingEquation ? 'Editar equação de carbono' : 'Nova equação de carbono'}
          </h2>
        </header>

        <div className="mb-4">
          <Input
            id="carbon-eq-name"
            label="Nome da equação"
            type="text"
            value={name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setName(e.target.value);
              setLocalError(null);
            }}
            placeholder="ex. Eucalyptus grandis - Schumacher & Hall Biomassa"
          />
        </div>

        <div className="mb-4 flex flex-col gap-1.5">
          <label htmlFor="carbon-equation-model" className="text-sm font-semibold text-verde-mata">
            Modelo de biomassa
          </label>
          <select
            id="carbon-equation-model"
            value={modelType}
            onChange={(e) => handleModelChange(e.target.value as CarbonEquationModelType)}
            className="h-11 w-full rounded-xl border border-[#D7D0C2] bg-white px-4 text-sm font-medium text-[#3B4439] outline-none transition-colors focus:border-verde-mata"
          >
            {(Object.keys(CARBON_EQUATION_MODELS) as CarbonEquationModelType[]).map((type) => (
              <option key={type} value={type}>
                {CARBON_EQUATION_MODELS[type].label}
              </option>
            ))}
          </select>
          <p className="text-sm text-verde-mata/60">{model.formula}</p>
        </div>

        <div className="mb-6 flex gap-4">
          <Input
            id="carbon-eq-beta0"
            label="β₀"
            type="text"
            inputMode="decimal"
            value={b0}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setB0(e.target.value);
              setLocalError(null);
            }}
            placeholder="0,0"
          />
          <Input
            id="carbon-eq-beta1"
            label="β₁"
            type="text"
            inputMode="decimal"
            value={b1}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setB1(e.target.value);
              setLocalError(null);
            }}
            placeholder="0,0"
          />
          {model.usesBeta2 && (
            <Input
              id="carbon-eq-beta2"
              label="β₂"
              type="text"
              inputMode="decimal"
              value={b2}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setB2(e.target.value);
                setLocalError(null);
              }}
              placeholder="0,0"
            />
          )}
        </div>

        {displayError && (
          <p role="alert" className="mb-4 text-sm font-medium text-coral-flor">
            {displayError}
          </p>
        )}

        <footer className="flex items-center justify-between">
          <Button
            type="button"
            label="Cancelar"
            onClick={onClose}
            disabled={isLoading}
            className="cursor-pointer rounded-xl border-2 border-[#D7D0C2] bg-transparent px-6 py-2.5 text-sm font-bold text-verde-mata transition-colors hover:bg-[#E4EDE2]/50 disabled:opacity-60"
          />
          <Button
            type="button"
            label={isLoading ? 'Salvando...' : 'Salvar equação'}
            onClick={handleSave}
            disabled={isLoading}
            className="cursor-pointer rounded-xl bg-verde-mata px-6 py-2.5 text-sm font-bold text-[#FAF8F3] transition-colors hover:bg-[#234B24] disabled:cursor-not-allowed disabled:opacity-60"
          />
        </footer>
      </div>
    </div>
  );
}
