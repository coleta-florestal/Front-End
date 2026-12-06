'use client';

import Button from '@/components/core/Button';

interface RemoveCarbonEquationModalProps {
  isOpen: boolean;
  equationName?: string;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export default function RemoveCarbonEquationModal({
  isOpen,
  equationName,
  onClose,
  onConfirm,
  isLoading = false,
}: RemoveCarbonEquationModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="remove-carbon-eq-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#FAF8F3] p-8 shadow-xl">
        <header className="mb-4">
          <h2 id="remove-carbon-eq-title" className="font-serif text-xl font-bold text-[#A84A3F]">
            Tem certeza que deseja remover a equação de carbono?
          </h2>
          {equationName && (
            <p className="mt-1 text-sm font-medium text-[#6D786E]">{equationName}</p>
          )}
        </header>

        <div className="mb-8 rounded-xl border border-[#E8D499] bg-[#FDF6E1] p-4 text-sm font-medium text-[#8F7425]">
          <p>
            Depois de removida, a equação de biomassa e carbono deixará de aparecer na tela de
            Processamento.
          </p>
        </div>

        <footer className="flex items-center justify-between gap-4">
          <Button
            type="button"
            label="Cancelar"
            onClick={onClose}
            disabled={isLoading}
            className="w-full cursor-pointer rounded-xl border-2 border-[#D7D0C2] bg-transparent px-6 py-2.5 text-sm font-bold text-[#2C5F2D] transition-colors hover:bg-[#E4EDE2]/50 disabled:opacity-60"
          />
          <Button
            type="button"
            label={isLoading ? 'Removendo...' : 'Sim, remover equação'}
            onClick={onConfirm}
            disabled={isLoading}
            className="w-full cursor-pointer rounded-xl bg-[#A84A3F] px-6 py-2.5 text-sm font-bold text-[#FAF8F3] transition-colors hover:bg-[#8A3A31] disabled:opacity-60"
          />
        </footer>
      </div>
    </div>
  );
}
