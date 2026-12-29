import { expect, test } from '@playwright/test'
import { mockKomari, uuid } from './komariFixture'

const legacy = ['Youtube', 'TikTok', 'Netflix', 'DisneyPlus', 'AmazonPrimeVideo', 'Reddit', 'ChatGPT', 'Claude', 'Bard']
const additions = ['HBOMax', 'iQiyi', 'Grok', 'MetaAI', 'Wikipedia']

for (const current of [false, true]) {
  test(`IPQA snapshot handles ${current ? '14 dual-stack services' : '9 legacy services without IPv6'} on mobile`, async ({ page, baseURL }) => {
    await mockKomari(page, baseURL!, 404, false, undefined, undefined, undefined, undefined, undefined, {
      enable_node_detail_ipqa: true,
    })
    await page.setViewportSize({ width: 375, height: 820 })
    await page.emulateMedia({ colorScheme: current ? 'dark' : 'light' })
    const keys = current ? [...legacy.slice(0, -1), 'Gemini', ...additions] : legacy
    const media = Object.fromEntries(keys.map(key => [key, { status: 'Yes', region: 'JP' }]))
    await page.route(/\/api\/plugin\/ipqa-alert-report\/v1\/nodes\/[^/]+\/latest(?:\?.*)?$/, route => route.fulfill({
      json: {
        schemaVersion: 1,
        nodeUuid: uuid,
        date: '2026-11-10',
        v4: { media },
        v6: current ? { media: { ...media, Grok: { status: '需验证' }, Wikipedia: { status: '只读' }, HBOMax: { status: '无IPv6' } } } : null,
        summary: { hasV4: true, hasV6: current, highestRiskCategory: 'Unknown', mediaSummary: {}, aiSummary: {} },
      },
    }))
    await page.goto(`/instance/${uuid}`)
    const card = page.locator('[data-node-detail-section="ipqa"]')
    await expect(card.getByText('Gemini', { exact: true })).toBeVisible()
    await expect(card.getByTitle('IPv4：Yes (JP)', { exact: true })).toHaveCount(current ? 5 : 3)
    await expect(card.getByTitle('Prime Video：Yes (JP)', { exact: true })).toHaveCount(current ? 2 : 1)
    if (current) {
      await expect(card.getByTitle('IPv6：需验证', { exact: true })).toBeVisible()
      await expect(card.getByTitle('Wikipedia：只读', { exact: true })).toBeVisible()
      await expect(card.getByTitle('HBOMax：无 IPv6', { exact: true })).toBeVisible()
      await expect(card.getByText('iQiyi', { exact: true })).toHaveCount(2)
    }
    else {
      await expect(card.getByTitle('IPv6：未检测/无v6', { exact: true })).toHaveCount(3)
      await expect(card.getByText('Wikipedia', { exact: true })).toHaveCount(0)
    }
    expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  })
}
