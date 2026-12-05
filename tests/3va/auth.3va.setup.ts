import { expect, test as setup } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../../playwright/.auth/3va-admin.json');

setup('autenticar administrador local 3VA', async ({ page }) => {
  setup.setTimeout(120_000);

  const email = process.env.TEST_3VA_ADMIN_EMAIL ?? 'admin.3va@glupta.local';
  const password = process.env.TEST_3VA_ADMIN_PASSWORD ?? 'Glupta3VA@2026';

  await page.goto('/');
  await page
    .getByLabel(/e-?mail/i)
    .or(page.getByPlaceholder(/e-?mail/i))
    .first()
    .fill(email);
  await page
    .getByLabel(/^senha/i)
    .or(page.getByPlaceholder(/^senha/i))
    .first()
    .fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Fazendas', exact: true })).toBeVisible({
    timeout: 90_000,
  });
  await expect(page).toHaveURL((url) => url.pathname === '/platform/fazendas');

  await page.context().storageState({ path: authFile });
});
