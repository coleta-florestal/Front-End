import { expect, type Locator, type Page } from '@playwright/test';

export class CarbonProcessingPage {
  readonly page: Page;
  readonly carbonCard: Locator;
  readonly processButton: Locator;
  readonly carbonResult: Locator;
  readonly scenariosSection: Locator;
  readonly compareSection: Locator;

  constructor(page: Page) {
    this.page = page;
    this.carbonCard = page.locator('#processamento-carbono');
    this.processButton = page.getByRole('button', { name: 'Processar dados' });
    this.carbonResult = page.locator('#carbono-resultado');
    this.scenariosSection = page.locator('#carbono-cenarios');
    this.compareSection = page.locator('#carbono-comparacao');
  }

  async goto(farmId: string, plotId: string) {
    await this.page.goto(`/platform/fazendas/${farmId}/${plotId}/processamento`);
    await expect(this.carbonCard).toBeVisible();
  }

  async setMethod(method: 'VOLUME_IPCC' | 'DIRECT_ALLOMETRIC') {
    await this.carbonCard.locator('#carbono-metodo').selectOption(method);
  }

  async setPreset(
    preset: 'EUCALYPTUS_IPCC' | 'EUCALYPTUS_GRANDIS' | 'EUCALYPTUS_UROPHYLLA' | 'CUSTOM',
  ) {
    await this.carbonCard.locator('#carbono-preset').selectOption(preset);
  }

  async setDirectEquation(equationId: string) {
    await this.carbonCard.locator('#carbono-equacao').selectOption(equationId);
  }

  async setWoodDensity(value: string) {
    await this.carbonCard.locator('#carbono-densidade').fill(value);
  }

  async setBef(value: string) {
    await this.carbonCard.locator('#carbono-bef').fill(value);
  }

  async setRootRatio(value: string) {
    await this.carbonCard.locator('#carbono-raiz').fill(value);
  }

  async setCarbonFraction(value: string) {
    await this.carbonCard.locator('#carbono-cf').fill(value);
  }

  async setBuffer(value: string) {
    await this.carbonCard.locator('#carbono-buffer').fill(value);
  }

  async setCreditPrice(value: string) {
    await this.carbonCard.locator('#carbono-preco').fill(value);
  }

  async setExcludeDeadAndFailed(checked: boolean) {
    const checkbox = this.carbonCard.locator('#carbono-excluir-mortas');
    if (checked) {
      await checkbox.check();
    } else {
      await checkbox.uncheck();
    }
  }

  async saveDefaultConfig() {
    await this.carbonCard
      .getByRole('button', { name: 'Salvar parâmetros padrão da fazenda' })
      .click();
  }

  async resetDefaultConfig() {
    await this.carbonCard.getByRole('button', { name: 'Restaurar padrão IPCC' }).click();
  }

  async processAll() {
    await this.processButton.click();
  }

  async saveScenario(name: string, notes = '') {
    await this.scenariosSection.locator('#cenario-nome').fill(name);
    if (notes) {
      await this.scenariosSection.locator('#cenario-observacoes').fill(notes);
    }
    await this.scenariosSection.getByRole('button', { name: 'Salvar cenário' }).click();
  }

  scenarioItem(name: string) {
    return this.scenariosSection.locator(`[data-carbon-scenario="${name}"]`);
  }
}
