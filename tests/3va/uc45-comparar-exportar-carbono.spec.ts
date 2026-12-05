import { expect, test } from '@playwright/test';
import fs from 'fs';
import { CARBON_MESSAGES } from '@/types/carbon';
import { clearScenariosViaApi, resetFarmCarbonConfigViaApi, SEED_IDS } from './helpers/api-reset';
import { CarbonProcessingPage } from './pages/CarbonProcessingPage';

test.describe('UC45 - Comparar Cenários de Carbono e Exportar Relatório Técnico', () => {
  let procPage: CarbonProcessingPage;

  test.beforeEach(async ({ page }) => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    procPage = new CarbonProcessingPage(page);
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
  });

  test.afterAll(async () => {
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
  });

  test('CT-045.01 - Comparar Cenário Conservador (R$ 40) com Cenário Otimista (R$ 80) validando +100,0%', async () => {
    await procPage.setCreditPrice('40');
    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();
    await procPage.saveScenario('Cenário Conservador');
    await expect(procPage.scenarioItem('Cenário Conservador')).toBeVisible();

    await procPage.setCreditPrice('80');
    await procPage.processAll();
    await procPage.saveScenario('Cenário Otimista');
    await expect(procPage.scenarioItem('Cenário Otimista')).toBeVisible();

    const optConservador = await procPage.compareSection
      .locator('#comparar-cenario-a option', { hasText: 'Cenário Conservador' })
      .getAttribute('value');
    const optOtimista = await procPage.compareSection
      .locator('#comparar-cenario-b option', { hasText: 'Cenário Otimista' })
      .getAttribute('value');

    await procPage.compareSection.locator('#comparar-cenario-a').selectOption(optConservador!);
    await procPage.compareSection.locator('#comparar-cenario-b').selectOption(optOtimista!);
    await procPage.compareSection.getByRole('button', { name: 'Comparar cenários' }).click();

    await expect(procPage.compareSection.locator('table')).toBeVisible();
    await expect(procPage.compareSection.locator('table')).toContainText('+100,0%');
  });

  test('CT-045.02 - Bloquear comparação quando o mesmo cenário é selecionado em A e B', async () => {
    await procPage.processAll();
    await procPage.saveScenario('Cenário A');
    await procPage.setCreditPrice('70');
    await procPage.saveScenario('Cenário B');

    const valA = await procPage.compareSection
      .locator('#comparar-cenario-a option', { hasText: 'Cenário A' })
      .getAttribute('value');

    await procPage.compareSection.locator('#comparar-cenario-a').selectOption(valA!);
    await procPage.compareSection.locator('#comparar-cenario-b').selectOption(valA!);
    await procPage.compareSection.getByRole('button', { name: 'Comparar cenários' }).click();

    await expect(procPage.compareSection.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C11);
  });

  test('CT-045.03 - Exibir aviso informativo quando há menos de 2 cenários salvos', async () => {
    await procPage.processAll();
    await procPage.saveScenario('Cenário Único');
    await expect(procPage.scenarioItem('Cenário Único')).toBeVisible();

    await expect(procPage.compareSection.getByRole('status')).toContainText(
      CARBON_MESSAGES.MSG_C12,
    );
    await expect(
      procPage.compareSection.getByRole('button', { name: 'Comparar cenários' }),
    ).toHaveCount(0);
  });

  test('CT-045.04 - Exportar CSV de carbono e validar conteúdo gerado', async () => {
    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();

    await procPage.page.getByRole('button', { name: 'Exportar relatório' }).click();
    const dialog = procPage.page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('radio', { name: /CSV de Carbono/i }).check();

    const downloadPromise = procPage.page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Exportar', exact: true }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^carbono-.*\.csv$/);
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const content = fs.readFileSync(filePath!, 'utf-8');
    expect(content).toContain('Resumo Consolidado de Carbono e Créditos');
    expect(content).toContain('Sequestro equivalente estimado (tCO2e)');
    expect(content).toContain('Carbono por Parcela');
  });

  test('CT-045.05 - Acionar Exportar relatório PDF validando opção complementar de carbono e window.print()', async () => {
    await procPage.page.evaluate(() => {
      (window as unknown as { __printed3va?: boolean; print: () => void }).print = () => {
        (window as unknown as { __printed3va?: boolean }).__printed3va = true;
      };
    });

    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();

    await procPage.page.getByRole('button', { name: 'Exportar relatório' }).click();
    const dialog = procPage.page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const includeCheckbox = dialog.getByRole('checkbox', {
      name: /Incluir seção complementar de Estoque de Carbono/i,
    });
    await expect(includeCheckbox).toBeChecked();
    await expect(procPage.page.locator('#relatorio-impressao-carbono')).toContainText(
      'Estoque de Carbono e Créditos (tCO₂e)',
    );

    await includeCheckbox.uncheck();
    await expect(procPage.page.locator('#relatorio-impressao-carbono')).toHaveCount(0);

    await includeCheckbox.check();
    await expect(procPage.page.locator('#relatorio-impressao-carbono')).toContainText(
      'Estoque de Carbono e Créditos (tCO₂e)',
    );

    await dialog.getByRole('button', { name: 'Exportar', exact: true }).click();
    const printed = await procPage.page.evaluate(
      () => (window as unknown as { __printed3va?: boolean }).__printed3va,
    );
    expect(printed).toBe(true);
  });
});
