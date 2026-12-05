import { expect, test } from '@playwright/test';
import { CARBON_MESSAGES } from '@/types/carbon';
import { clearScenariosViaApi, resetFarmCarbonConfigViaApi, SEED_IDS } from './helpers/api-reset';
import { CarbonProcessingPage } from './pages/CarbonProcessingPage';

test.describe('UC44 - Gerenciar Cenários de Simulação de Carbono', () => {
  let procPage: CarbonProcessingPage;

  test.beforeEach(async ({ page }) => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    procPage = new CarbonProcessingPage(page);
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();
  });

  test.afterAll(async () => {
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
  });

  test('CT-044.01 - Salvar cenário de carbono válido e confirmar persistência após recarregar', async () => {
    await procPage.saveScenario('Cenário Base 2026', 'Referência IPCC buffer 20%');

    await expect(procPage.scenariosSection.getByRole('status')).toContainText(
      CARBON_MESSAGES.MSG_C17,
    );
    await expect(procPage.scenarioItem('Cenário Base 2026')).toBeVisible();

    await procPage.page.reload();
    await expect(procPage.scenarioItem('Cenário Base 2026')).toBeVisible();
  });

  test('CT-044.02 - Recusar salvamento de cenário com nome vazio', async () => {
    await procPage.saveScenario('');

    await expect(procPage.scenariosSection.getByRole('alert')).toContainText(
      CARBON_MESSAGES.MSG_C09,
    );
  });

  test('CT-044.03 - Recusar salvamento de cenário com nome duplicado no mesmo talhão', async () => {
    await procPage.saveScenario('Cenário Base 2026');
    await expect(procPage.scenarioItem('Cenário Base 2026')).toBeVisible();

    await procPage.saveScenario('Cenário Base 2026');
    await expect(procPage.scenariosSection.getByRole('alert')).toContainText(
      CARBON_MESSAGES.MSG_C10,
    );
  });

  test('CT-044.04 - Excluir cenário salvo confirmando no modal e verificar remoção', async () => {
    await procPage.saveScenario('Cenário Para Excluir');
    await expect(procPage.scenarioItem('Cenário Para Excluir')).toBeVisible();

    await procPage
      .scenarioItem('Cenário Para Excluir')
      .getByRole('button', { name: 'Excluir' })
      .click();
    const modal = procPage.page
      .getByRole('dialog')
      .filter({ hasText: 'Excluir cenário de carbono' });
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: 'Confirmar exclusão' }).click();

    await expect(procPage.scenariosSection.getByRole('status')).toContainText(
      CARBON_MESSAGES.MSG_C18,
    );
    await expect(procPage.scenarioItem('Cenário Para Excluir')).toHaveCount(0);

    await procPage.page.reload();
    await expect(procPage.scenarioItem('Cenário Para Excluir')).toHaveCount(0);
  });

  test('CT-044.05 - Cancelar exclusão de cenário no modal mantendo o registro na listagem', async () => {
    await procPage.saveScenario('Cenário Mantido');
    await expect(procPage.scenarioItem('Cenário Mantido')).toBeVisible();

    await procPage.scenarioItem('Cenário Mantido').getByRole('button', { name: 'Excluir' }).click();
    const modal = procPage.page
      .getByRole('dialog')
      .filter({ hasText: 'Excluir cenário de carbono' });
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: 'Cancelar' }).click();

    await expect(modal).toBeHidden();
    await expect(procPage.scenarioItem('Cenário Mantido')).toBeVisible();
  });
});
