import { test, expect } from '@playwright/test';
import {
  getMaintenanceSignal,
  timeAgo,
  type MaintenanceRecord,
} from '../src/lib/components/observatory/PluginMaintenance/utils/maintenanceSignal';

const NOW = new Date('2026-12-23T00:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86400000).toISOString();
const level = (fields: Partial<MaintenanceRecord>) =>
  getMaintenanceSignal({ repo: 'a/b', checkedAt: daysAgo(0), status: 'ok', ...fields }, NOW).level;

test('Maintenance signal levels', () => {
  expect(level({ latestReleaseAt: daysAgo(400), lastHumanCommitAt: daysAgo(10) })).toBe('active');
  expect(level({ latestReleaseAt: daysAgo(182) })).toBe('active');
  expect(level({ latestReleaseAt: daysAgo(183) })).toBe('quiet');
  expect(level({ latestReleaseAt: daysAgo(366) })).toBe('inactive');
  // Bot commits alone are not activity
  expect(level({ lastCommitAt: daysAgo(1), lastHumanCommitAt: null })).toBe('inactive');
  expect(level({ archived: true, lastHumanCommitAt: daysAgo(1) })).toBe('archived');
  expect(level({ status: 'not_found' })).toBe('not_found');
});

test('Ages read naturally', () => {
  expect(timeAgo(daysAgo(0), NOW)).toBe('today');
  expect(timeAgo(daysAgo(1), NOW)).toBe('1 day ago');
  expect(timeAgo(daysAgo(100), NOW)).toBe('3 months ago');
  expect(timeAgo(daysAgo(800), NOW)).toBe('2 years ago');
});

test('Plugin page shows the maintenance card', async ({ page }) => {
  await page.goto('/plugins/system3-relay');
  await expect(page.getByRole('heading', { name: 'Maintenance' })).toBeVisible();
  await expect(page.getByTestId('maintenance-label')).not.toBeEmpty();
});
