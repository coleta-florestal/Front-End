import { expect, type Locator, type Page } from '@playwright/test';

export class CarbonEquationsPage {
  readonly page: Page;
  readonly section: Locator;
  readonly newButton: Locator;
  readonly modal: Locator;
  readonly deleteModal: Locator;

  constructor(page: Page) {
    this.page = page;
    this.section = page.locator('#admin-equacoes-carbono');
    this.newButton = this.section.getByRole('button', { name: '+ Nova equação de carbono' });
    this.modal = page.getByRole('dialog').filter({ hasText: /equação de carbono/i });
    this.deleteModal = page
      .getByRole('dialog')
      .filter({ hasText: 'Tem certeza que deseja remover a equação de carbono?' });
  }

  async goto() {
    await this.page.goto('/platform/painel-admin/equacao');
    await expect(
      this.section.getByRole('heading', { name: 'Equações de biomassa e carbono' }),
    ).toBeVisible();
  }

  card(name: string) {
    return this.section.locator(`[data-carbon-equation-card="${name}"]`);
  }

  async openNewModal() {
    await this.newButton.click();
    await expect(this.modal).toBeVisible();
  }

  async fillModal(opts: {
    name: string;
    modelType?: string;
    beta0?: string;
    beta1?: string;
    beta2?: string;
  }) {
    await this.modal.locator('#carbon-eq-name').fill(opts.name);
    if (opts.modelType) {
      await this.modal.locator('#carbon-equation-model').selectOption(opts.modelType);
    }
    if (opts.beta0 !== undefined) {
      await this.modal.locator('#carbon-eq-beta0').fill(opts.beta0);
    }
    if (opts.beta1 !== undefined) {
      await this.modal.locator('#carbon-eq-beta1').fill(opts.beta1);
    }
    if (opts.beta2 !== undefined) {
      await this.modal.locator('#carbon-eq-beta2').fill(opts.beta2);
    }
  }

  async saveModal() {
    await this.modal.getByRole('button', { name: 'Salvar equação' }).click();
  }
}
