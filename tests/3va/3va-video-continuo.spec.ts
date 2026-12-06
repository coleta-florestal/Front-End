import { BrowserContext, expect, Locator, Page, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { CARBON_MESSAGES } from '@/types/carbon';
import {
  API_URL,
  clearScenariosViaApi,
  CREDENTIALS_3VA,
  deleteCarbonEquationByNameViaApi,
  getAdminToken,
  resetFarmCarbonConfigViaApi,
  SEED_IDS,
} from './helpers/api-reset';
import { CarbonDashboardPage } from './pages/CarbonDashboardPage';
import { CarbonEquationsPage } from './pages/CarbonEquationsPage';
import { CarbonProcessingPage } from './pages/CarbonProcessingPage';

const VIDEO_OUTPUT_DIR = path.resolve(
  __dirname,
  '../../../02_engenharia_de_software/atividades/3va_extensao_carbono/video_raw',
);

async function digitarDevagar(locator: Locator, valor: string, delayMs = 45) {
  await locator.scrollIntoViewIfNeeded();
  await locator.click();
  await locator.press('ControlOrMeta+a');
  await locator.press('Backspace');
  if (valor.length > 0) {
    await locator.pressSequentially(valor, { delay: delayMs });
  }
}

function parsePtBrNumber(text: string): number {
  const cleaned = text
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  return Number(cleaned);
}

test.describe.serial('3ª VA - Execução Contínua dos 25 Casos de Teste (João Victor)', () => {
  let context: BrowserContext;
  let page: Page;
  let eqPage: CarbonEquationsPage;
  let procPage: CarbonProcessingPage;
  let dashPage: CarbonDashboardPage;

  test.beforeAll(async ({ browser }) => {
    fs.rmSync(VIDEO_OUTPUT_DIR, { recursive: true, force: true });
    fs.mkdirSync(VIDEO_OUTPUT_DIR, { recursive: true });

    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    await deleteCarbonEquationByNameViaApi('Eucalyptus grandis - Biomassa Teste 3VA');
    await deleteCarbonEquationByNameViaApi('Chave 2014 - Clone Teste 3VA');
    await deleteCarbonEquationByNameViaApi('Spurr Biomassa Temporária 3VA');

    context = await browser.newContext({
      baseURL: 'http://localhost:3000',
      viewport: { width: 1280, height: 720 },
      recordVideo: {
        dir: VIDEO_OUTPUT_DIR,
        size: { width: 1280, height: 720 },
      },
    });
    page = await context.newPage();
    eqPage = new CarbonEquationsPage(page);
    procPage = new CarbonProcessingPage(page);
    dashPage = new CarbonDashboardPage(page);

    // Login real na tela inicial com digitação visível (igual ATV 13)
    await page.goto('/');
    const emailInput = page
      .getByLabel(/e-?mail/i)
      .or(page.getByPlaceholder(/e-?mail/i))
      .first();
    const senhaInput = page
      .getByLabel(/^senha/i)
      .or(page.getByPlaceholder(/^senha/i))
      .first();

    await digitarDevagar(emailInput, CREDENTIALS_3VA.admin.email, 45);
    await digitarDevagar(senhaInput, CREDENTIALS_3VA.admin.password, 50);

    const entrarBtn = page.getByRole('button', { name: 'Entrar', exact: true });
    await entrarBtn.hover();
    await entrarBtn.click();

    await expect(page.getByRole('heading', { name: 'Fazendas', exact: true })).toBeVisible({
      timeout: 60_000,
    });
    await page.waitForTimeout(450);

    // Navega naturalmente para Admin > Equações
    const adminLink = page.locator('aside').getByRole('link', { name: 'Admin' });
    await adminLink.hover();
    await adminLink.click();
    const eqTab = page.getByRole('button', { name: 'Equações' });
    await expect(eqTab).toBeVisible();
    await eqTab.hover();
    await eqTab.click();
    await expect(
      eqPage.section.getByRole('heading', { name: 'Equações de biomassa e carbono' }),
    ).toBeVisible();
    await eqPage.section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
  });

  test.afterAll(async () => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    if (page && !page.isClosed()) {
      await page.waitForTimeout(1000);
    }
    if (context) {
      await context.close();
    }
  });

  // --------------------------------------------------------------------------
  // UC42 — Equações de Biomassa e Carbono (1..5)
  // --------------------------------------------------------------------------
  test('1/25 - CT-042.01 (UC42) - Cadastrar equação Schumacher & Hall (Biomassa)', async () => {
    const eqName = 'Eucalyptus grandis - Biomassa Teste 3VA';
    try {
      await eqPage.openNewModal();
      await digitarDevagar(eqPage.modal.locator('#carbon-eq-name'), eqName, 25);
      await eqPage.modal.locator('#carbon-equation-model').selectOption('BIOMASS_SCHUMACHER_HALL');
      await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta0'), '-2,51', 60);
      await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta1'), '1,95', 60);
      await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta2'), '0,91', 60);
      await eqPage.saveModal();

      await expect(eqPage.modal).toBeHidden();
      await expect(eqPage.section.getByRole('status')).toContainText(CARBON_MESSAGES.MSG_C19);
      await expect(eqPage.card(eqName)).toBeVisible();
      await eqPage.card(eqName).scrollIntoViewIfNeeded();
      await expect(eqPage.card(eqName).getByText('ATIVA', { exact: true })).toBeVisible();
      await page.waitForTimeout(600);
    } finally {
      await deleteCarbonEquationByNameViaApi(eqName);
    }
  });

  test('2/25 - CT-042.02 (UC42) - Cadastrar Chave (2014) e alternar Ativa/Inativa', async () => {
    const eqName = 'Chave 2014 - Clone Teste 3VA';
    await eqPage.goto();
    await eqPage.section.scrollIntoViewIfNeeded();

    try {
      await eqPage.openNewModal();
      await digitarDevagar(eqPage.modal.locator('#carbon-eq-name'), eqName, 25);
      await eqPage.modal.locator('#carbon-equation-model').selectOption('BIOMASS_CHAVE_2014');
      await eqPage.saveModal();

      await expect(eqPage.modal).toBeHidden();
      const card = eqPage.card(eqName);
      await card.scrollIntoViewIfNeeded();
      await expect(card.getByText('ATIVA', { exact: true })).toBeVisible();

      await card.getByRole('button', { name: 'Desativar' }).click();
      await expect(card.getByText('INATIVA', { exact: true })).toBeVisible();
      await page.waitForTimeout(400);

      await card.getByRole('button', { name: 'Ativar' }).click();
      await expect(card.getByText('ATIVA', { exact: true })).toBeVisible();
      await page.waitForTimeout(500);
    } finally {
      await deleteCarbonEquationByNameViaApi(eqName);
    }
  });

  test('3/25 - CT-042.03 (UC42) - Recusar cadastro de equação com nome vazio', async () => {
    await eqPage.openNewModal();
    await eqPage.modal.locator('#carbon-equation-model').selectOption('BIOMASS_SPURR');
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta0'), '1,5', 60);
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta1'), '0,02', 60);
    await eqPage.saveModal();

    await expect(eqPage.modal.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C07);
    await page.waitForTimeout(650);
    await eqPage.modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(eqPage.modal).toBeHidden();
  });

  test('4/25 - CT-042.04 (UC42) - Recusar Schumacher & Hall (Biomassa) sem β₂', async () => {
    await eqPage.openNewModal();
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-name'), 'Equação Incompleta Teste', 25);
    await eqPage.modal.locator('#carbon-equation-model').selectOption('BIOMASS_SCHUMACHER_HALL');
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta0'), '-2,4', 60);
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta1'), '1,9', 60);
    await eqPage.modal.locator('#carbon-eq-beta2').fill('');
    await eqPage.saveModal();

    await expect(eqPage.modal.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C08);
    await page.waitForTimeout(650);
    await eqPage.modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(eqPage.modal).toBeHidden();
  });

  test('5/25 - CT-042.05 (UC42) - Excluir equação com confirmação no modal', async () => {
    const eqName = 'Spurr Biomassa Temporária 3VA';
    await eqPage.openNewModal();
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-name'), eqName, 25);
    await eqPage.modal.locator('#carbon-equation-model').selectOption('BIOMASS_SPURR');
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta0'), '0,8', 60);
    await digitarDevagar(eqPage.modal.locator('#carbon-eq-beta1'), '0,024', 60);
    await eqPage.saveModal();
    await expect(eqPage.card(eqName)).toBeVisible();

    await eqPage.card(eqName).scrollIntoViewIfNeeded();
    await eqPage
      .card(eqName)
      .getByRole('button', { name: `Remover equação ${eqName}` })
      .click();
    await expect(eqPage.deleteModal).toBeVisible();
    await page.waitForTimeout(450);
    await eqPage.deleteModal.getByRole('button', { name: 'Sim, remover equação' }).click();

    await expect(eqPage.deleteModal).toBeHidden();
    await expect(eqPage.section.getByRole('status')).toContainText(CARBON_MESSAGES.MSG_C20);
    await expect(eqPage.card(eqName)).toHaveCount(0);
    await page.waitForTimeout(600);
  });

  // --------------------------------------------------------------------------
  // UC43 — Configurar Parâmetros e Calcular Estoque de Carbono e Créditos (6..10)
  // --------------------------------------------------------------------------
  test('6/25 - CT-043.01 (UC43) - Salvar parâmetros padrão (E. grandis) e Processar dados', async () => {
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    await procPage.carbonCard.scrollIntoViewIfNeeded();

    await procPage.setPreset('EUCALYPTUS_GRANDIS');
    await procPage.setBuffer('15');
    await procPage.setCreditPrice('65');
    await procPage.saveDefaultConfig();
    await expect(procPage.carbonCard.getByRole('status')).toContainText(CARBON_MESSAGES.MSG_C16);
    await page.waitForTimeout(450);

    await procPage.processButton.scrollIntoViewIfNeeded();
    await procPage.processButton.hover();
    await procPage.processAll();

    await expect(procPage.carbonResult).toBeVisible();
    await procPage.carbonResult.scrollIntoViewIfNeeded();
    await expect(procPage.carbonResult).toContainText('Buffer 15%');
    await page.waitForTimeout(700);
  });

  test('7/25 - CT-043.02 (UC43) - Processar via equação alométrica direta com hipsometria', async () => {
    await resetFarmCarbonConfigViaApi(SEED_IDS.farmEucaliptoId);
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    await procPage.carbonCard.scrollIntoViewIfNeeded();

    await procPage.setMethod('DIRECT_ALLOMETRIC');
    await procPage.setDirectEquation(SEED_IDS.carbChaveId);
    await procPage.processAll();

    await expect(procPage.carbonResult).toBeVisible();
    await procPage.carbonResult.scrollIntoViewIfNeeded();
    await expect(procPage.carbonResult).toContainText('Equação alométrica');
    await expect(procPage.carbonResult.locator('#carbono-selo-alturas')).toContainText(
      '11 medidas · 2 estimadas pela relação hipsométrica · 0 sem altura',
    );
    await page.waitForTimeout(700);
  });

  test('8/25 - CT-043.03 (UC43) - Comprovar exclusão de árvores mortas/falhas', async () => {
    await procPage.carbonCard.scrollIntoViewIfNeeded();
    await procPage.setMethod('VOLUME_IPCC');
    await procPage.setExcludeDeadAndFailed(true);
    await procPage.processAll();
    await expect(procPage.carbonResult.locator('#carbono-selo-arvores')).toContainText(
      'Árvores elegíveis: 12 de 13 (1 mortas/falhas desconsideradas)',
    );
    const co2Excl = parsePtBrNumber(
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
    const co2Incl = parsePtBrNumber(
      await procPage.carbonResult
        .locator('dt', { hasText: 'Sequestro equivalente' })
        .locator('..')
        .locator('dd')
        .innerText(),
    );
    expect(co2Incl).toBeGreaterThan(co2Excl);
    await procPage.carbonResult.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
  });

  test('9/25 - CT-043.04 (UC43) - Bloquear processamento em talhão com parcela pendente', async () => {
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT02PendenteId);
    await expect(page.locator('#processamento-bloqueio')).toBeVisible();
    await expect(procPage.processButton).toBeDisabled();
    await page.waitForTimeout(650);
  });

  test('10/25 - CT-043.05 (UC43) - Recusar processamento quando preço é zero', async () => {
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    await procPage.carbonCard.scrollIntoViewIfNeeded();
    await procPage.setCreditPrice('0');
    await procPage.processAll();

    await expect(procPage.carbonCard.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C06);
    await page.waitForTimeout(650);
    await procPage.setCreditPrice('50');
  });

  // --------------------------------------------------------------------------
  // UC44 — Cenários de Simulação de Carbono (11..15)
  // --------------------------------------------------------------------------
  test('11/25 - CT-044.01 (UC44) - Salvar cenário válido e confirmar persistência', async () => {
    await procPage.processAll();
    await expect(procPage.carbonResult).toBeVisible();
    await procPage.scenariosSection.scrollIntoViewIfNeeded();

    await procPage.saveScenario('Cenário Base 2026', 'Referência IPCC buffer 20%');
    await expect(procPage.scenariosSection.getByRole('status')).toContainText(
      CARBON_MESSAGES.MSG_C17,
    );
    await expect(procPage.scenarioItem('Cenário Base 2026')).toBeVisible();
    await page.waitForTimeout(600);
  });

  test('12/25 - CT-044.02 (UC44) - Recusar cenário com nome vazio', async () => {
    await procPage.saveScenario('');
    await expect(procPage.scenariosSection.getByRole('alert')).toContainText(
      CARBON_MESSAGES.MSG_C09,
    );
    await page.waitForTimeout(600);
  });

  test('13/25 - CT-044.03 (UC44) - Recusar cenário com nome duplicado no talhão', async () => {
    await procPage.saveScenario('Cenário Base 2026');
    await expect(procPage.scenariosSection.getByRole('alert')).toContainText(
      CARBON_MESSAGES.MSG_C10,
    );
    await page.waitForTimeout(600);
  });

  test('14/25 - CT-044.04 (UC44) - Excluir cenário com confirmação no modal', async () => {
    await procPage.saveScenario('Cenário Para Excluir');
    await expect(procPage.scenarioItem('Cenário Para Excluir')).toBeVisible();

    await procPage
      .scenarioItem('Cenário Para Excluir')
      .getByRole('button', { name: 'Excluir' })
      .click();
    const modal = page.getByRole('dialog').filter({ hasText: 'Excluir cenário de carbono' });
    await expect(modal).toBeVisible();
    await page.waitForTimeout(450);
    await modal.getByRole('button', { name: 'Confirmar exclusão' }).click();

    await expect(procPage.scenariosSection.getByRole('status')).toContainText(
      CARBON_MESSAGES.MSG_C18,
    );
    await expect(procPage.scenarioItem('Cenário Para Excluir')).toHaveCount(0);
    await page.waitForTimeout(550);
  });

  test('15/25 - CT-044.05 (UC44) - Cancelar exclusão mantendo cenário na lista', async () => {
    await procPage
      .scenarioItem('Cenário Base 2026')
      .getByRole('button', { name: 'Excluir' })
      .click();
    const modal = page.getByRole('dialog').filter({ hasText: 'Excluir cenário de carbono' });
    await expect(modal).toBeVisible();
    await page.waitForTimeout(450);
    await modal.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toBeHidden();
    await expect(procPage.scenarioItem('Cenário Base 2026')).toBeVisible();
    await page.waitForTimeout(500);
  });

  // --------------------------------------------------------------------------
  // UC45 — Comparação de Cenários e Exportação CSV / PDF (16..20)
  // --------------------------------------------------------------------------
  test('16/25 - CT-045.03 (UC45) - Exibir aviso com menos de 2 cenários salvos', async () => {
    await expect(procPage.compareSection.getByRole('status')).toContainText(
      CARBON_MESSAGES.MSG_C12,
    );
    await expect(
      procPage.compareSection.getByRole('button', { name: 'Comparar cenários' }),
    ).toHaveCount(0);
    await page.waitForTimeout(550);
  });

  test('17/25 - CT-045.01 (UC45) - Comparar Cenário Conservador (R$ 40) e Otimista (R$ 80)', async () => {
    await clearScenariosViaApi(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);
    await procPage.goto(SEED_IDS.farmEucaliptoId, SEED_IDS.plotT01ClonalId);

    await procPage.carbonCard.scrollIntoViewIfNeeded();
    await procPage.setCreditPrice('40');
    await procPage.processAll();
    await procPage.scenariosSection.scrollIntoViewIfNeeded();
    await procPage.saveScenario('Cenário Conservador');
    await expect(procPage.scenarioItem('Cenário Conservador')).toBeVisible();

    await procPage.carbonCard.scrollIntoViewIfNeeded();
    await procPage.setCreditPrice('80');
    await procPage.processAll();
    await procPage.scenariosSection.scrollIntoViewIfNeeded();
    await procPage.saveScenario('Cenário Otimista');
    await expect(procPage.scenarioItem('Cenário Otimista')).toBeVisible();

    await procPage.compareSection.scrollIntoViewIfNeeded();
    const optCons = await procPage.compareSection
      .locator('#comparar-cenario-a option', { hasText: 'Cenário Conservador' })
      .getAttribute('value');
    const optOtim = await procPage.compareSection
      .locator('#comparar-cenario-b option', { hasText: 'Cenário Otimista' })
      .getAttribute('value');

    await procPage.compareSection.locator('#comparar-cenario-a').selectOption(optCons!);
    await procPage.compareSection.locator('#comparar-cenario-b').selectOption(optOtim!);
    await procPage.compareSection.getByRole('button', { name: 'Comparar cenários' }).click();

    await expect(procPage.compareSection.locator('table')).toContainText('+100,0%');
    await page.waitForTimeout(750);
  });

  test('18/25 - CT-045.02 (UC45) - Bloquear comparação com mesmo cenário em A e B', async () => {
    const optCons = await procPage.compareSection
      .locator('#comparar-cenario-a option', { hasText: 'Cenário Conservador' })
      .getAttribute('value');
    await procPage.compareSection.locator('#comparar-cenario-a').selectOption(optCons!);
    await procPage.compareSection.locator('#comparar-cenario-b').selectOption(optCons!);
    await procPage.compareSection.getByRole('button', { name: 'Comparar cenários' }).click();

    await expect(procPage.compareSection.getByRole('alert')).toContainText(CARBON_MESSAGES.MSG_C11);
    await page.waitForTimeout(600);
  });

  test('19/25 - CT-045.04 (UC45) - Baixar CSV de Carbono pelo modal unificado e validar conteúdo', async () => {
    await page.getByRole('button', { name: 'Exportar relatório' }).scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Exportar relatório' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('radio', { name: /CSV de Carbono/i }).check();
    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Exportar', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^carbono-.*\.csv$/);
    const filePath = await download.path();
    const content = fs.readFileSync(filePath!, 'utf-8');
    expect(content).toContain('Resumo Consolidado de Carbono e Créditos');
    await page.waitForTimeout(550);
  });

  test('20/25 - CT-045.05 (UC45) - Acionar Exportar relatório PDF com seção complementar de carbono', async () => {
    await page.evaluate(() => {
      (window as unknown as { __printed3vaVideo?: boolean; print: () => void }).print = () => {
        (window as unknown as { __printed3vaVideo?: boolean }).__printed3vaVideo = true;
      };
    });
    await page.getByRole('button', { name: 'Exportar relatório' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('radio', { name: 'PDF', exact: true }).check();
    const includeCheckbox = dialog.getByRole('checkbox', {
      name: /Incluir seção complementar de Estoque de Carbono/i,
    });
    await expect(includeCheckbox).toBeChecked();
    await expect(page.locator('#relatorio-impressao-carbono')).toContainText(
      'Estoque de Carbono e Créditos (tCO₂e)',
    );
    await dialog.getByRole('button', { name: 'Exportar', exact: true }).click();
    const printed = await page.evaluate(
      () => (window as unknown as { __printed3vaVideo?: boolean }).__printed3vaVideo,
    );
    expect(printed).toBe(true);
    await page.waitForTimeout(550);
  });

  // --------------------------------------------------------------------------
  // UC46 — Indicadores Consolidados de Carbono no Dashboard (21..25)
  // --------------------------------------------------------------------------
  test('21/25 - CT-046.01 (UC46) - Exibir 4 KPIs e gráfico na Fazenda Eucalipto Verde', async () => {
    const dashNav = page.locator('aside').getByRole('link', { name: 'Dashboard' });
    await dashNav.hover();
    await dashNav.click();
    await expect(page.getByRole('heading', { name: 'Dashboards' })).toBeVisible();

    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);
    await expect(dashPage.carbonSection).toBeVisible();
    await dashPage.carbonSection.scrollIntoViewIfNeeded();
    await expect(
      dashPage.carbonSection.getByText('Estoque de carbono', { exact: true }),
    ).toBeVisible();
    await expect(
      dashPage.carbonSection.getByText('Receita estimada', { exact: true }),
    ).toBeVisible();
    await expect(dashPage.carbonChart).toBeVisible();
    await page.waitForTimeout(750);
  });

  test('22/25 - CT-046.02 (UC46) - Trocar para Fazenda Serra Alta e atualizar KPIs', async () => {
    await dashPage.farmSelect.scrollIntoViewIfNeeded();
    await dashPage.selectFarm(SEED_IDS.farmSerraAltaId);
    await dashPage.carbonSection.scrollIntoViewIfNeeded();
    await expect(dashPage.carbonSection).toContainText('Talhão T01 - Maduro');
    await page.waitForTimeout(700);
  });

  test('23/25 - CT-046.03 (UC46) - Refletir alteração do preço do crédito para R$ 100,00', async () => {
    await dashPage.farmSelect.scrollIntoViewIfNeeded();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);
    await expect(dashPage.carbonChart).toBeVisible();

    const revenueCard = dashPage.carbonSection.locator('article', { hasText: 'Receita estimada' });
    const beforeValue = parsePtBrNumber(await revenueCard.locator('strong').innerText());

    const token = await getAdminToken();
    const res = await fetch(`${API_URL}/carbon/farms/${SEED_IDS.farmEucaliptoId}/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ creditPriceBrl: 100 }),
    });
    expect(res.ok).toBe(true);

    await page.reload();
    await dashPage.selectFarm(SEED_IDS.farmEucaliptoId);
    await dashPage.carbonSection.scrollIntoViewIfNeeded();
    await expect(dashPage.carbonChart).toBeVisible();
    const afterValue = parsePtBrNumber(await revenueCard.locator('strong').innerText());
    expect(afterValue).toBeCloseTo(beforeValue * 2, 1);
    await page.waitForTimeout(700);
  });

  test('24/25 - CT-046.04 (UC46) - Estado informativo para fazenda sem parcelas concluídas', async () => {
    await dashPage.farmSelect.scrollIntoViewIfNeeded();
    await dashPage.selectFarm(SEED_IDS.farmNovaId);
    await expect(dashPage.emptyState).toBeVisible();
    await dashPage.emptyState.scrollIntoViewIfNeeded();
    await expect(dashPage.emptyState).toContainText(CARBON_MESSAGES.MSG_C13);
    await page.waitForTimeout(650);
  });

  test('25/25 - CT-046.05 (UC46) - Tratar falha HTTP 500 na API sem quebrar a tela', async () => {
    await page.route('**/dashboard/*', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Erro simulado' }),
      });
    });

    try {
      await dashPage.goto();
      await expect(page.getByText(CARBON_MESSAGES.MSG_C14)).toBeVisible();
      await page.waitForTimeout(700);
    } finally {
      await page.unroute('**/dashboard/*');
    }
  });
});
