'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  createCarbonEquation,
  deleteCarbonEquation,
  getCarbonEquations,
  updateCarbonEquation,
  updateCarbonEquationStatus,
} from '@/app/api/api';
import Button from '@/components/core/Button';
import { Trash } from '@/components/core/Icons';
import CarbonEquationModal from '@/components/modal/admin/CarbonEquationModal';
import RemoveCarbonEquationModal from '@/components/modal/admin/RemoveCarbonEquationModal';
import {
  CARBON_EQUATION_MODELS,
  CARBON_MESSAGES,
  CarbonEquation,
  CreateCarbonEquationDto,
} from '@/types/carbon';

const formatCoef = (value: number) => String(value).replace('.', ',');

export default function CarbonEquationsSection() {
  const [equations, setEquations] = useState<CarbonEquation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [activeEquation, setActiveEquation] = useState<CarbonEquation | null>(null);

  const load = useCallback(
    () =>
      getCarbonEquations()
        .then(setEquations)
        .catch((err) =>
          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar as equações de carbono.',
          ),
        )
        .finally(() => setIsLoading(false)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (
    action: () => Promise<unknown>,
    fallback: string,
    successText?: string,
  ) => {
    setError(null);
    setStatusMessage(null);
    setIsActionLoading(true);
    try {
      await action();
      await load();
      if (successText) setStatusMessage(successText);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
      return false;
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSave = async (dto: CreateCarbonEquationDto) => {
    const id = activeEquation?.id;
    const saved = await runAction(
      () => (id ? updateCarbonEquation(id, dto) : createCarbonEquation(dto)),
      'Não foi possível salvar a equação de carbono.',
      id ? 'Equação de biomassa e carbono atualizada com sucesso.' : CARBON_MESSAGES.MSG_C19,
    );
    if (saved) setIsFormModalOpen(false);
  };

  const handleToggleStatus = (eq: CarbonEquation) =>
    runAction(
      () => updateCarbonEquationStatus(eq.id, !eq.isActive),
      'Não foi possível alterar o status da equação.',
    );

  const handleConfirmRemove = async () => {
    if (!activeEquation) return;
    await runAction(
      () => deleteCarbonEquation(activeEquation.id),
      'Não foi possível remover a equação de carbono.',
      CARBON_MESSAGES.MSG_C20,
    );
    setIsRemoveModalOpen(false);
  };

  return (
    <article
      id="admin-equacoes-carbono"
      className="flex w-full flex-col rounded-2xl border border-[#DFDBD0] bg-white p-6 shadow-sm sm:p-8"
    >
      <header className="mb-6 flex flex-col gap-4 border-b border-[#E8E4DA] pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="font-serif text-2xl font-bold text-verde-mata">
            Equações de biomassa e carbono
          </h2>
          <p className="text-sm font-medium text-[#6D786E]">
            Modelos alométricos diretos (Schumacher &amp; Hall Biomassa, Spurr Biomassa e Chave et
            al. 2014) disponíveis na etapa de Carbono do Processamento.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setStatusMessage(null);
            setActiveEquation(null);
            setIsFormModalOpen(true);
          }}
          className="cursor-pointer whitespace-nowrap rounded-xl border-2 border-[#D7D0C2] bg-transparent px-5 py-2.5 text-sm font-bold text-verde-mata transition-colors hover:bg-[#E4EDE2]/50"
        >
          + Nova equação de carbono
        </button>
      </header>

      {error && !isFormModalOpen && (
        <p role="alert" className="mb-4 text-sm font-medium text-coral-flor">
          {error}
        </p>
      )}

      {statusMessage && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-[#E8F0EA] px-4 py-2.5 text-sm font-medium text-verde-mata"
        >
          {statusMessage}
        </p>
      )}

      <div className="flex flex-col gap-4">
        {isLoading ? (
          <p className="text-sm font-medium text-[#6D786E]">Carregando equações de carbono...</p>
        ) : equations.length > 0 ? (
          equations.map((eq) => {
            const model = CARBON_EQUATION_MODELS[eq.modelType];
            return (
              <article
                key={eq.id}
                data-carbon-equation-card={eq.name}
                className="flex w-full flex-col justify-between rounded-2xl border border-[#DFDBD0] bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center"
              >
                <div className="mb-4 flex flex-col gap-1 sm:mb-0">
                  <h3 className="font-newsreader text-xl font-bold text-verde-mata">{eq.name}</h3>
                  <p className="text-sm font-medium text-[#6D786E]">
                    {model?.label ?? eq.modelType}
                    {eq.beta0 != null && ` · β₀ ${formatCoef(eq.beta0)}`}
                    {eq.beta1 != null && ` · β₁ ${formatCoef(eq.beta1)}`}
                    {model?.usesBeta2 && eq.beta2 != null && ` · β₂ ${formatCoef(eq.beta2)}`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {eq.isActive ? (
                    <span className="rounded-full bg-[#E4EDE2] px-3 py-1 text-sm font-bold text-verde-mata">
                      ATIVA
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#EFECE4] px-3 py-1 text-sm font-bold text-[#6D786E]">
                      INATIVA
                    </span>
                  )}

                  <Button
                    type="button"
                    label="Editar"
                    onClick={() => {
                      setError(null);
                      setStatusMessage(null);
                      setActiveEquation(eq);
                      setIsFormModalOpen(true);
                    }}
                    className="cursor-pointer rounded-xl border border-[#D7D0C2] bg-white px-4 py-2 text-sm font-bold text-[#3B4439] transition-colors hover:border-verde-mata hover:text-verde-mata"
                  />

                  <Button
                    type="button"
                    label={eq.isActive ? 'Desativar' : 'Ativar'}
                    onClick={() => handleToggleStatus(eq)}
                    disabled={isActionLoading}
                    className="cursor-pointer rounded-xl border border-[#D7D0C2] bg-white px-4 py-2 text-sm font-bold text-[#3B4439] transition-colors hover:border-verde-mata hover:text-verde-mata disabled:opacity-50"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStatusMessage(null);
                      setActiveEquation(eq);
                      setIsRemoveModalOpen(true);
                    }}
                    className="ml-2 cursor-pointer rounded-xl p-2 text-[#A84A3F] transition-colors hover:bg-[#FDF6E1]"
                    title="Remover equação de carbono"
                    aria-label={`Remover equação ${eq.name}`}
                  >
                    <Trash className="h-5 w-5" />
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <p className="text-sm font-medium text-[#6D786E]">
            Nenhuma equação de biomassa e carbono cadastrada no sistema.
          </p>
        )}
      </div>

      {isFormModalOpen && (
        <CarbonEquationModal
          key={activeEquation?.id ?? 'nova-carbono'}
          onClose={() => setIsFormModalOpen(false)}
          onSave={handleSave}
          editingEquation={activeEquation}
          isLoading={isActionLoading}
          error={error}
        />
      )}

      <RemoveCarbonEquationModal
        isOpen={isRemoveModalOpen}
        equationName={activeEquation?.name}
        onClose={() => setIsRemoveModalOpen(false)}
        onConfirm={handleConfirmRemove}
        isLoading={isActionLoading}
      />
    </article>
  );
}
