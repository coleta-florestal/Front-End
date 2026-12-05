import { expect, type Locator, type Page } from '@playwright/test';

export class CarbonDashboardPage {
  readonly page: Page;
  readonly farmSelect: Locator;
  readonly carbonSection: Locator;
  readonly carbonChart: Locator;
  readonly emptyState: Locator;

  constructor(page: Page) {
    this.page = page;
    this.farmSelect = page.getByRole('combobox', { name: 'Fazenda' });
    this.carbonSection = page.locator('#dashboard-carbono');
    this.carbonChart = page.locator('#dashboard-carbono-grafico');
    this.emptyState = page.locator('#dashboard-carbono-vazio');
  }

  async goto() {
    await this.page.goto('/platform/dashboards');
    await expect(this.page.getByRole('heading', { name: 'Dashboards' })).toBeVisible();
  }

  async selectFarm(farmId: string) {
    await this.farmSelect.selectOption(farmId);
  }
}
