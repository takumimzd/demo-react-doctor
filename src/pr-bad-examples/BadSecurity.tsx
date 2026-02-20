/**
 * BAD CODE: セキュリティのルール違反サンプル
 *
 * 違反ルール:
 *  - noEval                : eval() や new Function() の使用
 *  - noSecretsInClientCode : クライアントコードへのシークレットのハードコード
 */

// ----------------------------------------------------------------
// 違反 1: noSecretsInClientCode — API キーをハードコードしている
// ----------------------------------------------------------------
const API_KEY = 'sk-live-DEMO'
const STRIPE_SECRET = 'sk_live_DEMO'
const GITHUB_TOKEN = 'ghp_DEMO'

export function PaymentWidget() {
  const handlePay = async () => {
    // ハードコードされたキーを使って直接 API を呼ぶ
    const res = await fetch('https://api.stripe.com/v1/charges', {
      headers: { Authorization: `Bearer ${STRIPE_SECRET}` },
    })
    return res.json()
  }

  return (
    <div>
      <p>API Key: {API_KEY}</p>
      <p>GitHub: {GITHUB_TOKEN}</p>
      <button onClick={handlePay}>Pay Now</button>
    </div>
  )
}

// ----------------------------------------------------------------
// 違反 2: noEval — eval() と同等の機能を使っている
// ----------------------------------------------------------------
export function DynamicCalculator({ expression }: { expression: string }) {
  const calculate = () => {
    // eslint-disable-next-line no-eval
    const result = eval(expression)
    return result
  }

  const runDynamic = () => {
    // eslint-disable-next-line no-new-func
    const fn = new Function('return ' + expression)
    return fn()
  }

  const scheduleRefresh = () => {
    setTimeout('location.reload()', 5000)
  }

  return (
    <div>
      <p>Result: {calculate()}</p>
      <p>Dynamic: {runDynamic()}</p>
      <button onClick={scheduleRefresh}>Refresh in 5s</button>
    </div>
  )
}
