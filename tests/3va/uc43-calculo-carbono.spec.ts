import { expect, test } from '@playwright/test';
import { CARBON_MESSAGES } from '@/types/carbon';
import { resetFarmCarbonConfigViaApi, SEED_IDS } from './helpers/api-reset';
import { CarbonProcessingPage } from './pages/CarbonProcessingPage';

function parsePtBrNumber(text: string): number {
  const cleaned = text
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  return Number(cleaned);
}

test.describe('UC43 - Configurar Parâmetros e Calcular Estoque de Carbono e Créditos', () => {
  let procPage: CarbonProcessingPage;

  test.beforeEach(async ({ page }) => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    procPage = new CarbonProcessingPage(page);
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
  });

  test.afterAll(async () => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
  });

  test('CT-043.01 - Salvar parâmetros padrão da fazenda (E. grandis) e processar dados via método IPCC', async () => {
    await procPage.setPreset('EUCALYPTUS_GRANDIS');
    await procPage.setBuffer('15');
    await procPage.setCreditPrice('65');
    await procPage.saveDefaultConfig();

    await expect(procPage.carbonCard.getByRole('status')).toContainText(CARBON_MESSAGES.MSG_C16);

    await procPage.page.reload();
    await expect(procPage.carbonCard.locator('#carbono-preset')).toHaveValue('EUCALYPTUS_GRANDIS');
    await expect(procPage.carbonCard.locator('#carbono-buffer')).toHaveValue('15');
    await expect(procPage.carbonCard.locator('#carbono-preco')).toHaveValue('65');

    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();
    await expect(procPage.carbonResult).toContainText('tCO₂e');
    await expect(procPage.carbonResult).toContainText('R$');
    await expect(procPage.carbonResult).toContainText('Buffer 15%');
  });

  test('CT-043.02 - Processar via equação alométrica direta reutilizando alturas estimadas pela relação hipsométrica', async () => {
    await procPage.setMethod('DIRECT_ALLOMETRIC');
    await procPage.setDirectEquation(SEED_IDS.carbChaveId);
    await procPage.processAll();

    await expect(procPage.carbonResult).toBeVisible();
    await expect(procPage.carbonResult).toContainText('Equação alométrica');
    await expect(procPage.carbonResult.locator('#carbono-selo-alturas')).toContainText(
      '11 medidas · 2 estimadas pela relação hipsométrica · 0 sem altura',
    );
  });

  test('CT-043.03 - Comprovar redução do estoque vivo ao desconsiderar árvores mortas e falhas', async () => {
    await procPage.setExcludeDeadAndFailed(true);
    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();
    await expect(procPage.carbonResult.locator('#carbono-selo-arvores')).toContainText(
      'Árvores elegíveis: 12 de 13 (1 mortas/falhas desconsideradas)',
    );
    const co2Excluindo = parsePtBrNumber(
      await procPage.carbonResult
        .locator('dt', { hasText: 'Sequestro equivalente' })
        .locator('..')
        .locator('dd')
        .innerText(),
    );

    await procPage.setExcludeDeadAndFailed(false);
    await procPage.processAll();
    await expect(procPage.carbonResult.locator('#carbono-selo-arvores')).toContainText(
      'Árvores elegíveis: 13 de 13 (0 mortas/falhas desconsideradas)',
    );
    const co2Incluindo = parsePtBrNumber(
      await procPage.carbonResult
        .locator('dt', { hasText: 'Sequestro equivalente' })
        .locator('..')
        .locator('dd')
        .innerText(),
    );

    expect(co2Incluindo).toBeGreaterThan(co2Excluindo);
  });

  test('CT-043.04 - Bloquear processamento de carbono em talhão sem parcelas concluídas', async () => {
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT02PendenteId);

    await expect(procPage.page.locator('#processamento-bloqueio')).toBeVisible();
    await expect(procPage.processButton).toBeDisabled();
  });

  test('CT-043.05 - Recusar processamento quando preço unitário do crédito é zero', async () => {
    await procPage.setCreditPrice('0');
    await procPage.processAll();

    await expect(procPage.carbonCard.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C06);
    await expect(procPage.carbonResult).toHaveCount(0);
  });
});
