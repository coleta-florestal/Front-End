import { expect, test } from '@playwright/test';
import { CARBON_MESSAGES } from '@/types/carbon';
import { getAdminToken, resetFarmCarbonConfigViaApi, SEED_IDS, API_URL } from './helpers/api-reset';
import { CarbonDashboardPage } from './pages/CarbonDashboardPage';

function parseCurrency(text: string): number {
  const cleaned = text
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  return Number(cleaned);
}

test.describe('UC46 - Visualizar Indicadores de Carbono e Créditos no Dashboard da Fazenda', () => {
  let dashPage: CarbonDashboardPage;

  test.beforeEach(async ({ page }) => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    dashPage = new CarbonDashboardPage(page);
  });

  test.afterAll(async () => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
  });

  test('CT-046.01 - Exibir 4 KPIs de carbono e gráfico por talhão na Fazenda Eucalipto Verde', async () => {
    await dashPage.goto();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);

    await expect(dashPage.carbonSection).toBeVisible();
    await expect(
      dashPage.carbonSection.getByText('Estoque de carbono', { exact: true }),
    ).toBeVisible();
    await expect(
      dashPage.carbonSection.getByText('Sequestro equivalente', { exact: true }),
    ).toBeVisible();
    await expect(
      dashPage.carbonSection.getByText('Créditos elegíveis', { exact: true }),
    ).toBeVisible();
    await expect(
      dashPage.carbonSection.getByText('Receita estimada', { exact: true }),
    ).toBeVisible();
    await expect(dashPage.carbonChart).toBeVisible();
    await expect(dashPage.carbonChart).toContainText('Talhão T01 - Clonal Completo');
    await expect(dashPage.carbonChart).toContainText('Talhão T02 - Pendente');
  });

  test('CT-046.02 - Trocar para Fazenda Serra Alta e atualizar indicadores e gráfico de carbono', async () => {
    await dashPage.goto();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);
    await expect(dashPage.carbonChart).toContainText('Talhão T01 - Clonal Completo');

    await dashPage.selectFarm(SEED_IDS.farmSerraAltaId);
    await expect(dashPage.carbonChart).toContainText('Talhão T01 - Maduro');
    await expect(dashPage.carbonChart).not.toContainText('Talhão T02 - Pendente');
  });

  test('CT-046.03 - Refletir no Dashboard a alteração do preço do crédito para R$ 100,00', async () => {
    await dashPage.goto();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);
    await expect(dashPage.carbonChart).toBeVisible();

    const revenueCard = dashPage.carbonSection.locator('article', { hasText: 'Receita estimada' });
    const beforeValue = parseCurrency(await revenueCard.locator('strong').innerText());

    const token = await getAdminToken();
    const putRes = await fetch(`${API_URL}/carbon/farms/${SEED_IDS.farmEucaliptoId}/config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ creditPriceBrl: 100 }),
    });
    expect(putRes.ok).toBe(true);

    await dashPage.page.reload();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);
    await expect(dashPage.carbonChart).toBeVisible();
    const afterValue = parseCurrency(await revenueCard.locator('strong').innerText());

    expect(afterValue).toBeCloseTo(beforeValue * 2, 1);
  });

  test('CT-046.04 - Exibir estado informativo quando fazenda não possui parcelas concluídas', async () => {
    await dashPage.goto();
    await dashPage.selectFarm(SEED_IDS.farmNovaId);

    await expect(dashPage.emptyState).toBeVisible();
    await expect(dashPage.emptyState).toContainText(CARBON_MESSAGES.MSG_C13);
  });

  test('CT-046.05 - Tratar falha na API de resumo sem quebrar a tela e exibir mensagem literal de erro', async () => {
    await dashPage.page.route('**/dashboard/*', (route) => route.abort());
    await dashPage.goto();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);

    await expect(
      dashPage.page.getByRole('alert').filter({ hasText: CARBON_MESSAGES.MSG_C14 }),
    ).toBeVisible();
    await expect(dashPage.page.getByRole('heading', { name: 'Dashboards' })).toBeVisible();
  });
});
