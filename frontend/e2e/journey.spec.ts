import { test, expect } from '@playwright/test'

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000'

test('完整决策排练旅程', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))

  // 1. 示例档案直达驾驶舱
  await page.goto(`${BASE}/?demo=1`)
  await expect(page.getByRole('heading', { name: /要不要从材料转到计算机/ })).toBeVisible()
  await expect(page.getByText('先不选，先把每条路看清楚。')).toBeVisible()

  // 2. 四条主路都在
  for (const name of ['材料 + 考研', '转 CS + 就业', '材料 + CS 复合', 'Gap + 项目']) {
    await expect(page.getByText(name).first()).toBeVisible()
  }

  // 3. 决策体检报告
  await page.getByRole('button', { name: '决策体检报告' }).click()
  await expect(page.getByText('把一次纠结，变成一张可以带走的体检单。')).toBeVisible()
  await page.getByRole('button', { name: '关闭' }).first().click()

  // 4. 3D 推演
  await page.getByRole('button', { name: '3D 推演' }).click()
  await expect(page.getByText(/把五条路|把六条路/)).toBeVisible()
  await page.getByRole('button', { name: '返回档案板' }).click()

  // 5. 平行剧场
  await page.getByRole('button', { name: '剧场', exact: true }).click()
  await expect(page.getByText('让不同的声音，在同一张桌子上说话。')).toBeVisible()

  // 6. 退路
  await page.getByRole('button', { name: /如果这条路失败了呢/ }).first().click()
  await expect(page.getByText(/失败|退路/).first()).toBeVisible()

  // 7. 实验场完成一个实验（可选，取决于当前 demo 状态）
  await page.getByRole('button', { name: '实验场', exact: true }).click()
  const finish = page.getByRole('button', { name: /我完成了这个实验/ }).first()
  if (await finish.count()) {
    await finish.click()
    const support = page.getByRole('button', { name: '支持了假设' }).first()
    if (await support.count()) await support.click()
  }

  // 8. 日志 + 版本回放
  await page.getByRole('button', { name: '日志', exact: true }).click()
  await expect(page.getByText('一份稿子的修订记录。')).toBeVisible()
  await page.getByRole('button', { name: /版本回放/ }).click()
  await expect(page.getByText(/把这份决策稿，倒回去看。|回放|版本/).first()).toBeVisible()
  await expect(page.getByText(/完整性已验证|旧版稿子/).first()).toBeVisible()
  await page.screenshot({ path: '../docs/screenshots/e2e_journey.png', fullPage: true })
  await page.screenshot({ path: '../docs/screenshots/verify_chain.png', fullPage: true })

  expect(errors, `page errors: ${errors.join('; ')}`).toEqual([])
})
