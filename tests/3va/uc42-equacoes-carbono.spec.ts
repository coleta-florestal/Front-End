import { expect, test } from '@playwright/test';
import { CARBON_MESSAGES } from '@/types/carbon';
import { deleteCarbonEquationByNameViaApi } from './helpers/api-reset';
import { CarbonEquationsPage } from './pages/CarbonEquationsPage';

test.describe('UC42 - Cadastrar e Gerenciar Equações de Biomassa e Carbono', () => {
  let eqPage: CarbonEquationsPage;

  test.beforeEach(async ({ page }) => {
    eqPage = new CarbonEquationsPage(page);
    await eqPage.goto();
  });

  test('CT-042.01 - Cadastrar equação Schumacher & Hall (Biomassa) válida e confirmar persistência', async () => {
    const eqName = 'Eucalyptus grandis - Biomassa Teste 3VA';
    await deleteCarbonEquationByNameViaApi(eqName);
    await eqPage.goto();

    try {
      await eqPage.openNewModal();
      await eqPage.fillModal({
        name: eqName,
        modelType: 'BIOMASS_SCHUMACHER_HALL',
        beta0: '-2,51',
        beta1: '1,95',
        beta2: '0,91',
      });
      await eqPage.saveModal();

      await expect(eqPage.modal).toBeHidden();
      await expect(eqPage.section.getByRole('status')).toContainText(CARBON_MESSAGES.MSG_C19);
      await expect(eqPage.card(eqName)).toBeVisible();
      await expect(eqPage.card(eqName).getByText('ATIVA', { exact: true })).toBeVisible();

      await eqPage.page.reload();
      await expect(eqPage.card(eqName)).toBeVisible();
    } finally {
      await deleteCarbonEquationByNameViaApi(eqName);
    }
  });

  test('CT-042.02 - Cadastrar equação Chave et al. (2014) e alternar status entre Ativa e Inativa', async () => {
    const eqName = 'Chave 2014 - Clone Teste 3VA';
    await deleteCarbonEquationByNameViaApi(eqName);
    await eqPage.goto();

    try {
      await eqPage.openNewModal();
      await eqPage.fillModal({
        name: eqName,
        modelType: 'BIOMASS_CHAVE_2014',
      });
      await eqPage.saveModal();

      await expect(eqPage.modal).toBeHidden();
      const card = eqPage.card(eqName);
      await expect(card).toBeVisible();
      await expect(card.getByText('ATIVA', { exact: true })).toBeVisible();

      await card.getByRole('button', { name: 'Desativar' }).click();
      await expect(card.getByText('INATIVA', { exact: true })).toBeVisible();

      await card.getByRole('button', { name: 'Ativar' }).click();
      await expect(card.getByText('ATIVA', { exact: true })).toBeVisible();
    } finally {
      await deleteCarbonEquationByNameViaApi(eqName);
    }
  });

  test('CT-042.03 - Recusar cadastro de equação de carbono com nome vazio', async () => {
    await eqPage.openNewModal();
    await eqPage.fillModal({
      name: '',
      modelType: 'BIOMASS_SPURR',
      beta0: '1,5',
      beta1: '0,02',
    });
    await eqPage.saveModal();

    await expect(eqPage.modal).toBeVisible();
    await expect(eqPage.modal.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C07);
  });

  test('CT-042.04 - Recusar cadastro de Schumacher & Hall (Biomassa) sem coeficiente β₂', async () => {
    await eqPage.openNewModal();
    await eqPage.fillModal({
      name: 'Equação Incompleta Teste',
      modelType: 'BIOMASS_SCHUMACHER_HALL',
      beta0: '-2,4',
      beta1: '1,9',
      beta2: '',
    });
    await eqPage.saveModal();

    await expect(eqPage.modal).toBeVisible();
    await expect(eqPage.modal.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C08);
  });

  test('CT-042.05 - Excluir equação de biomassa e carbono com confirmação no modal', async () => {
    const eqName = 'Spurr Biomassa Temporária 3VA';
    await deleteCarbonEquationByNameViaApi(eqName);
    await eqPage.goto();

    await eqPage.openNewModal();
    await eqPage.fillModal({
      name: eqName,
      modelType: 'BIOMASS_SPURR',
      beta0: '0,8',
      beta1: '0,024',
    });
    await eqPage.saveModal();
    await expect(eqPage.card(eqName)).toBeVisible();

    await eqPage
      .card(eqName)
      .getByRole('button', { name: `Remover equação ${eqName}` })
      .click();
    await expect(eqPage.deleteModal).toBeVisible();
    await eqPage.deleteModal.getByRole('button', { name: 'Sim, remover equação' }).click();

    await expect(eqPage.deleteModal).toBeHidden();
    await expect(eqPage.section.getByRole('status')).toContainText(CARBON_MESSAGES.MSG_C20);
    await expect(eqPage.card(eqName)).toHaveCount(0);
  });
});
