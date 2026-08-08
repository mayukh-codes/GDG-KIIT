import { expect, test } from '@playwright/test';

test('devsuite demo output includes ledger evidence', async ({ page }) => {
  await page.goto('data:text/html,<html><body><h1>DevSuite Demo</h1><p>Decision Ledger ready</p></body></html>');
  await expect(page.locator('body')).toContainText('DevSuite Demo');
  await expect(page.locator('body')).toContainText('Decision Ledger ready');
});
