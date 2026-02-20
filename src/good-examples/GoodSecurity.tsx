/**
 * GOOD CODE: セキュリティの修正版
 *
 * 修正内容:
 *  - noSecretsInClientCode → import.meta.env（Vite の環境変数）に移動
 *  - noEval                → eval() / new Function() を安全な実装に置き換え
 */

// ----------------------------------------------------------------
// 修正 1: noSecretsInClientCode — 環境変数を使う
// ----------------------------------------------------------------
// Vite では import.meta.env.VITE_XXX が公開される環境変数
// シークレットは .env ファイルに記述し、ソースコードにハードコードしない
const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT as string | undefined

export function PaymentWidget() {
  async function initiatePayment() {
    // シークレットキーはクライアントに渡さず、サーバー経由で呼ぶ
    const res = await fetch('/api/payment/create-charge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
    return res.json()
  }

  return (
    <div>
      <p>Endpoint: {API_ENDPOINT ?? '(not configured)'}</p>
      <button onClick={initiatePayment}>Pay Now</button>
    </div>
  )
}

// ----------------------------------------------------------------
// 修正 2: noEval — eval() を安全な実装に置き換える
// ----------------------------------------------------------------

// 四則演算のみを安全にパースする関数（eval の代替）
function safeCalculate(expression: string): number | null {
  // 数字・演算子・スペース・小数点のみ許可するホワイトリスト
  if (!/^[\d\s+\-*/().]+$/.test(expression)) {
    console.warn('Invalid expression:', expression)
    return null
  }
  try {
    // Function コンストラクタを使わず、安全にパースする
    const tokens = expression.trim().split(/\s+/)
    if (tokens.length === 3) {
      const [a, op, b] = tokens
      const numA = parseFloat(a)
      const numB = parseFloat(b)
      switch (op) {
        case '+': return numA + numB
        case '-': return numA - numB
        case '*': return numA * numB
        case '/': return numB !== 0 ? numA / numB : null
      }
    }
    return null
  } catch {
    return null
  }
}

export function DynamicCalculator({ expression }: { expression: string }) {
  const result = safeCalculate(expression)

  function scheduleRefresh() {
    // setTimeout の文字列引数の代わりにアロー関数を使う
    setTimeout(() => location.reload(), 5000)
  }

  return (
    <div>
      <p>Result: {result ?? 'Invalid expression'}</p>
      <button onClick={scheduleRefresh}>Refresh in 5s</button>
    </div>
  )
}
