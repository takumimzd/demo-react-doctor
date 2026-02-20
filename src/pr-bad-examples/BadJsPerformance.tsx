/**
 * BAD CODE: JavaScript パフォーマンスのルール違反サンプル
 *
 * 違反ルール:
 *  - jsCombineIterations  : .filter().map() の二重イテレーション
 *  - jsEarlyExit          : 3段以上のネストした if 文
 *  - asyncParallel        : 独立した await を 3+ 個直列で実行
 *  - jsMinMaxLoop         : sort()[0] で最小値・最大値を取得
 *  - jsSetMapLookups      : ループ内で array.includes() を呼んでいる
 *  - jsCacheStorage       : localStorage を同じキーで複数回読んでいる
 */

// ----------------------------------------------------------------
// 違反 1: jsCombineIterations — filter + map で二重イテレーション
// ----------------------------------------------------------------
type Product = { id: number; name: string; active: boolean; price: number }

export function getActiveProductNames(products: Product[]) {
  return products
    .filter((p) => p.active)
    .map((p) => p.name)
}

// ----------------------------------------------------------------
// 違反 2: jsMinMaxLoop — sort()[0] で最小値・最大値を取得
// ----------------------------------------------------------------
export function getPriceRange(products: Product[]) {
  const prices = products.map((p) => p.price)
  const minPrice = [...prices].sort((a, b) => a - b)[0]
  const maxPrice = [...prices].sort((a, b) => b - a)[0]
  return { minPrice, maxPrice }
}

// ----------------------------------------------------------------
// 違反 3: jsSetMapLookups — ループ内で array.includes() を呼んでいる
// ----------------------------------------------------------------
export function filterByAllowList(
  items: { id: number; label: string }[],
  allowList: number[]
) {
  const results = []
  for (const item of items) {
    if (allowList.includes(item.id)) {
      results.push(item.label)
    }
  }
  return results
}

// ----------------------------------------------------------------
// 違反 4: jsCacheStorage — localStorage を同じキーで複数回読んでいる
// ----------------------------------------------------------------
export function loadUserPreferences() {
  const theme = localStorage.getItem('user-theme')
  const fontSize = localStorage.getItem('user-font-size')

  const displayTheme = localStorage.getItem('user-theme') // 2回目
  const activeTheme = localStorage.getItem('user-theme')  // 3回目

  return { theme, fontSize, displayTheme, activeTheme }
}

// ----------------------------------------------------------------
// 違反 5: jsEarlyExit — 3段以上のネストした if 文
// ----------------------------------------------------------------
export function processOrder(
  isLoggedIn: boolean,
  hasPermission: boolean,
  isActive: boolean,
  orderId: number
) {
  if (isLoggedIn) {
    if (hasPermission) {
      if (isActive) {
        console.log('Processing order:', orderId)
        return { success: true, orderId }
      }
    }
  }
  return { success: false }
}

// ----------------------------------------------------------------
// 違反 6: asyncParallel — 独立した await を 3 個直列で実行
// ----------------------------------------------------------------
async function fetchUser(id: number) {
  return { id, name: 'Alice' }
}
async function fetchPosts(id: number) {
  return [{ id: 1, title: 'Post', userId: id }]
}
async function fetchComments(id: number) {
  return [{ id: 1, body: 'Comment', userId: id }]
}

export async function loadUserDashboard(userId: number) {
  const user = await fetchUser(userId)
  const posts = await fetchPosts(userId)
  const comments = await fetchComments(userId)
  return { user, posts, comments }
}
