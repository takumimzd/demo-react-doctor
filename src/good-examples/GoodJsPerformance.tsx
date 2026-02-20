/**
 * GOOD CODE: JavaScript パフォーマンスの修正版
 *
 * 修正内容:
 *  - jsCombineIterations  → reduce で 1 パスにまとめる
 *  - jsEarlyExit          → 早期リターンでネストを平坦化
 *  - asyncParallel        → Promise.all で並列実行
 *  - jsMinMaxLoop         → Math.min / Math.max で O(n)
 *  - jsSetMapLookups      → Set で O(1) ルックアップ
 *  - jsCacheStorage       → 1回読んで変数にキャッシュ
 */

// ----------------------------------------------------------------
// 修正 1: jsCombineIterations — reduce で 1 パスに統合
// ----------------------------------------------------------------
type Product = { id: number; name: string; active: boolean; price: number }

export function getActiveProductNames(products: Product[]) {
  // filter + map (O(2n)) → reduce (O(n))
  return products.reduce<string[]>((acc, p) => {
    if (p.active) acc.push(p.name)
    return acc
  }, [])
}

// ----------------------------------------------------------------
// 修正 2: jsMinMaxLoop — Math.min / Math.max で O(n)
// ----------------------------------------------------------------
export function getPriceRange(products: Product[]) {
  const prices = products.map((p) => p.price)
  // sort()[0] (O(n log n)) → Math.min/max (O(n))
  const minPrice = Math.min(...prices)
  const maxPrice = Math.max(...prices)
  return { minPrice, maxPrice }
}

// ----------------------------------------------------------------
// 修正 3: jsSetMapLookups — Set で O(1) ルックアップ
// ----------------------------------------------------------------
export function filterByAllowList(
  items: { id: number; label: string }[],
  allowList: number[]
) {
  // ループ内の includes() (O(n²)) → Set.has() (O(n + m))
  const allowSet = new Set(allowList)
  const results = []
  for (const item of items) {
    if (allowSet.has(item.id)) {
      results.push(item.label)
    }
  }
  return results
}

// ----------------------------------------------------------------
// 修正 4: jsCacheStorage — 1 回読んで変数にキャッシュ
// ----------------------------------------------------------------
export function loadUserPreferences() {
  // 同じキーへの複数呼び出し → 1 回読んで変数に保持
  const userTheme = localStorage.getItem('user-theme')
  const fontSize = localStorage.getItem('user-font-size')

  // userTheme を再利用（localStorage を再度読まない）
  const displayTheme = userTheme
  const activeTheme = userTheme

  return { theme: userTheme, fontSize, displayTheme, activeTheme }
}

// ----------------------------------------------------------------
// 修正 5: jsEarlyExit — 早期リターンでネストを平坦化
// ----------------------------------------------------------------
export function processOrder(
  isLoggedIn: boolean,
  hasPermission: boolean,
  isActive: boolean,
  orderId: number
) {
  // 3段ネスト → 早期リターンで平坦化
  if (!isLoggedIn) return { success: false }
  if (!hasPermission) return { success: false }
  if (!isActive) return { success: false }

  console.log('Processing order:', orderId)
  return { success: true, orderId }
}

// ----------------------------------------------------------------
// 修正 6: asyncParallel — Promise.all で並列実行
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
  // 直列 await (時間 = A + B + C) → Promise.all (時間 = max(A, B, C))
  const [user, posts, comments] = await Promise.all([
    fetchUser(userId),
    fetchPosts(userId),
    fetchComments(userId),
  ])
  return { user, posts, comments }
}
