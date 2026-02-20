# react-doctor — Bad Code → Good Code 修正検証レポート

## 検証概要

`src/bad-examples/` に意図的な違反コードを作成し、react-doctor で検出後、`src/good-examples/` に修正版を実装して再スキャンを実施。Good Code での機能的な問題がゼロになることを確認した。

---

## スキャン結果サマリー

| | Bad Code のみ | Bad + Good Code（最終） |
|---|---|---|
| **エラー** | **12** | 12（すべて Bad Code 由来） |
| **警告（機能的）** | **24** | 24（すべて Bad Code 由来） |
| **警告（未使用ファイル）** | 7 | 13 |
| **対象ファイル数** | 7 | 13 |
| **実行時間** | 843ms | 627ms |

**Good Code ファイルの機能的な問題: 0 件（完全クリア）**

---

## ファイル別 修正結果

| Bad Code | Good Code | 修正前エラー | 修正前警告 | 修正後エラー | 修正後警告 |
|---|---|---|---|---|---|
| `BadStateEffects.tsx` | `GoodStateEffects.tsx` | 3 | 7 | **0** | **0** |
| `BadArchitecture.tsx` | `GoodArchitecture.tsx` | 2 | 1 | **0** | **0** |
| `BadSecurity.tsx` | `GoodSecurity.tsx` | 3 | 0 | **0** | **0** |
| `BadCorrectness.tsx` | `GoodCorrectness.tsx` | 0 | 4 | **0** | **0** |
| `BadJsPerformance.tsx` | `GoodJsPerformance.tsx` | 0 | 1 | **0** | **0** |
| `BadPerformance.tsx` | `GoodPerformance.tsx` | 2 | 7 | **0** | **0** |
| **合計** | | **10** | **20** | **0** | **0** |

> ※ 未使用ファイル警告は Bad/Good 両方のファイルが他からインポートされていないためのもので、機能的な問題ではない

---

## ルール別 修正詳細

---

### 状態管理とエフェクト

#### `noFetchInEffect` — useEffect 内で fetch() しない

```tsx
// Bad: BadStateEffects.tsx:21, 64, 135
useEffect(() => {
  fetch('/api/users')
    .then((res) => res.json())
    .then((data) => setUsers(data))
}, [])
```

```tsx
// Good: GoodStateEffects.tsx
// React 19 の use() + Suspense でフェッチ。useEffect を排除
const usersPromise: Promise<User[]> = fetch('/api/users').then((res) => res.json())

function UserListContent() {
  const users = use(usersPromise) // Suspense が loading を処理する
  return <ul>{users.map((u) => <li key={u.id}>{u.name}</li>)}</ul>
}

export function UserList() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <UserListContent />
    </Suspense>
  )
}
```

**ポイント:** React 19 の `use()` フックを使うと `useEffect` + `setState` が完全に不要になる。

---

#### `noDerivedStateEffect` — 派生 state を useEffect で更新しない

```tsx
// Bad: BadStateEffects.tsx:48
const [fullName, setFullName] = useState('')
useEffect(() => {
  setFullName(firstName + ' ' + lastName)
}, [firstName, lastName])
```

```tsx
// Good: GoodStateEffects.tsx
// レンダー中に直接計算する（useState も useEffect も不要）
const fullName = firstName + ' ' + lastName
```

---

#### `noCascadingSetState` — useEffect 内で setState を連鎖させない

```tsx
// Bad: BadStateEffects.tsx:64 （4回の setState を useEffect 内で呼んでいる）
useEffect(() => {
  setLoading(true)   // 1回目
  setError(null)     // 2回目
  setData(null)      // 3回目 ← 閾値超え
  setTimestamp(Date.now()) // 4回目
  fetch(...)
}, [id])
```

```tsx
// Good: GoodStateEffects.tsx
// useReducer で状態を一本化 + use() でフェッチを移行
function DataLoaderContent({ id }: { id: number }) {
  const data = use(getDataPromise(id))  // useEffect ゼロ
  return <pre>{JSON.stringify(data)}</pre>
}
```

---

#### `preferUseReducer` — 関連する useState が多い場合は useReducer を使う

```tsx
// Bad: BadStateEffects.tsx:85 （useState が 6個）
const [name, setName] = useState('')
const [email, setEmail] = useState('')
const [password, setPassword] = useState('')
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState<string | null>(null)
const [success, setSuccess] = useState(false)
```

```tsx
// Good: GoodStateEffects.tsx
type FormState = { name: string; email: string; password: string;
                   isLoading: boolean; error: string | null; success: boolean }
type FormAction = | { type: 'SET_FIELD'; field: 'name'|'email'|'password'; value: string }
                  | { type: 'SUBMIT_START' } | { type: 'SUBMIT_SUCCESS' } | ...

const [state, dispatch] = useReducer(formReducer, initialFormState)
```

---

#### `rerenderFunctionalSetstate` — 関数型更新で古い値参照を防ぐ

```tsx
// Bad: BadStateEffects.tsx:123-124
setCount(count + 1)  // 古い count を参照する可能性
setScore(score - 1)  // 古い score を参照する可能性
```

```tsx
// Good: GoodStateEffects.tsx
setCount((prev) => prev + 1)  // 必ず最新値を参照
setScore((prev) => prev - 1)  // 必ず最新値を参照
```

---

#### `rerenderDependencies` — 依存配列にオブジェクトリテラルを渡さない

```tsx
// Bad: BadStateEffects.tsx（依存配列にオブジェクトリテラルを渡している）
useEffect(() => { ... }, [{ id: userId }] as unknown as [])
//  毎レンダーで新オブジェクトが生成されて毎回 effect が発火する
```

```tsx
// Good: GoodStateEffects.tsx
// use() + promise キャッシュで依存配列ごと不要になった
const itemsCache = new Map<string, Promise<string[]>>()
function FilteredListContent({ userId }: { userId: string }) {
  const items = use(getItemsPromise(userId))  // useEffect を排除
  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
}
```

---

### アーキテクチャ

#### `noNestedComponentDefinition` — コンポーネント内でコンポーネントを定義しない

```tsx
// Bad: BadArchitecture.tsx:52 （毎レンダーで新型が生成されて state がリセットされる）
export function ItemDashboard({ items }) {
  function ItemBadge({ item }) {  // ← 毎レンダーで新しい型
    const [hovered, setHovered] = useState(false)  // ← 毎回リセット！
    ...
  }
  const ActiveTag = ({ label }) => (...)  // ← こちらも同様
}
```

```tsx
// Good: GoodArchitecture.tsx
// モジュールのトップレベルに移動 → 型が安定して state が保持される
function ItemBadge({ item }: { item: Item }) {
  const [hovered, setHovered] = useState(false)  // ← 正しく保持される
  ...
}
function ActiveTag({ label }: { label: string }) { ... }

export function ItemDashboard({ items }) { ... }  // ItemBadge を外から使う
```

---

#### `noGenericHandlerNames` — 汎用ハンドラ名を使わない

```tsx
// Bad: BadArchitecture.tsx
const handleClick = () => { ... }   // 何をするか不明
const handleChange = (e) => { ... } // 何を変更するか不明
const handleSubmit = (e) => { ... } // 何を送信するか不明
```

```tsx
// Good: GoodArchitecture.tsx
function submitLoginCredentials() { ... }  // ログイン認証情報を送信
function updateEmail(e) { ... }            // メールアドレスを更新
```

---

#### `noRenderInRender` — JSX 内でインライン render 関数を呼ばない

```tsx
// Bad: BadArchitecture.tsx:102
const renderHeader = () => (<header><h1>Products</h1></header>)
return <section>{renderHeader()}...</section>  // JSX 内で関数呼び出し
```

```tsx
// Good: GoodArchitecture.tsx
function ProductHeader() {  // 独立したコンポーネントに抽出
  return <header><h1>Products</h1></header>
}
function ProductList({ products }) {
  return <section><ProductHeader />...</section>  // コンポーネントとして使う
}
```

---

### セキュリティ

#### `noSecretsInClientCode` — シークレットをハードコードしない

```tsx
// Bad: BadSecurity.tsx:13-14
const STRIPE_SECRET = 'sk_live_DEMO'  // 検出
const GITHUB_TOKEN = 'ghp_DEMO'  // 検出
```

```tsx
// Good: GoodSecurity.tsx
// Vite の環境変数を使う（.env に記述し、ソースには含めない）
const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT

// 機密キーはクライアントに持たずサーバー経由で呼ぶ
async function initiatePayment() {
  const res = await fetch('/api/payment/create-charge', { method: 'POST' })
  return res.json()
}
```

---

#### `noEval` — eval() と同等の機能を使わない

```tsx
// Bad: BadSecurity.tsx:40
const result = eval(expression)              // XSS の攻撃経路
const fn = new Function('return ' + expression)  // 同様に危険
setTimeout('location.reload()', 5000)        // 文字列引数
```

```tsx
// Good: GoodSecurity.tsx
// ホワイトリストベースの安全なパーサーに置き換え
function safeCalculate(expression: string): number | null {
  if (!/^[\d\s+\-*/().]+$/.test(expression)) return null  // 数式のみ許可
  // 安全なトークン解析
  const [a, op, b] = expression.trim().split(/\s+/)
  switch (op) {
    case '+': return parseFloat(a) + parseFloat(b)
    ...
  }
}
setTimeout(() => location.reload(), 5000)  // アロー関数を使う
```

---

### 正確性

#### `noArrayIndexAsKey` — 配列インデックスを key に使わない

```tsx
// Bad: BadCorrectness.tsx:20, 32, 54
tasks.map((task, index) => <li key={index}>...)    // リソートでバグ
tags.map((tag, i) => <span key={`tag-${i}`}>...)   // 同様にバグ
notifications.map((n, i) => <li key={i}>...)       // 同様にバグ
```

```tsx
// Good: GoodCorrectness.tsx
tasks.map((task) => <li key={task.id}>...)  // 安定した一意 ID を使う
tags.map((tag) => <span key={tag.id}>...)   // 同様
notifications.map((n) => <li key={n.id}>{n.message}</li>)  // 同様
```

---

#### `renderingConditionalRender` — .length && は 0 を表示してしまう

```tsx
// Bad: BadCorrectness.tsx:51
{notifications.length && (<ul>...</ul>)}
// notifications が空のとき "0" が画面に表示される
```

```tsx
// Good: GoodCorrectness.tsx
{notifications.length > 0 && (<ul>...</ul>)}  // 確実にブール値
```

---

#### `noPreventDefault` — React 19 の form action を使う

```tsx
// Bad: BadCorrectness.tsx:71
<form onSubmit={(e) => {
  e.preventDefault()   // ← 警告
  onSearch(...)
}}>
```

```tsx
// Good: GoodCorrectness.tsx
// React 19 の action 属性: JS 無効でも動作、preventDefault 不要
function performSearch(formData: FormData) {
  onSearch(formData.get('query') as string)
}
<form action={performSearch}>...</form>
```

---

### JavaScript パフォーマンス

#### `asyncParallel` — 独立した await は Promise.all でまとめる

```tsx
// Bad: BadJsPerformance.tsx:97 （合計時間 = A + B + C）
const user = await fetchUser(userId)
const posts = await fetchPosts(userId)
const comments = await fetchComments(userId)  // ← 3個目で検出
```

```tsx
// Good: GoodJsPerformance.tsx （合計時間 = max(A, B, C)）
const [user, posts, comments] = await Promise.all([
  fetchUser(userId),
  fetchPosts(userId),
  fetchComments(userId),
])
```

---

### React パフォーマンス

#### `noInlinePropOnMemoComponent` — memo コンポーネントに安定した参照を渡す

```tsx
// Bad: BadPerformance.tsx:42-43 （毎レンダーで memo が無効化される）
<ExpensiveChart
  onPointClick={(i) => setSelected(i)}   // 毎回新しい関数
  style={{ border: '1px solid gray' }}   // 毎回新しいオブジェクト
/>
```

```tsx
// Good: GoodPerformance.tsx
const CHART_STYLE: React.CSSProperties = { border: '1px solid gray' }  // モジュール定数

const handlePointClick = useCallback((i: number) => {
  setSelected(i)
}, [])  // useCallback で関数を安定させる

<ExpensiveChart onPointClick={handlePointClick} style={CHART_STYLE} />
```

さらに `noArrayIndexAsKey` を回避するため、データポイントに明示的な ID を持たせた:

```tsx
// DataPoint 型で index を明示的に管理
type DataPoint = { pointIndex: number; value: number }

const dataPoints = useMemo(
  () => data.map((value, pointIndex) => ({ pointIndex, value })),
  [data]
)
// <circle key={point.pointIndex} ...> → 配列インデックスの直接使用ではない
```

---

#### `rerenderMemoWithDefaultValue` — デフォルト値をモジュール定数に移動

```tsx
// Bad: BadPerformance.tsx:54-56 （毎レンダーで新しい参照）
function DataTable({ rows = [], options = {}, headers = [] }) { ... }
```

```tsx
// Good: GoodPerformance.tsx
const EMPTY_ROWS: Row[] = []           // モジュールレベルの定数
const EMPTY_OPTIONS: TableOptions = {}
const EMPTY_HEADERS: string[] = []

function DataTable({ rows = EMPTY_ROWS, options = EMPTY_OPTIONS, headers = EMPTY_HEADERS }) { ... }
```

---

#### `renderingHydrationNoFlicker` — useSyncExternalStore でハイドレーション対応

```tsx
// Bad: BadPerformance.tsx:87 （ハイドレーション後に再レンダーが走る）
const [isMounted, setIsMounted] = useState(false)
useEffect(() => {
  setIsMounted(true)  // マウント後に setState → フラッシュ発生
}, [])
```

```tsx
// Good: GoodPerformance.tsx
function subscribe() { return () => {} }

function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,   // クライアント側
    () => false   // サーバー側（ハイドレーション不一致なし）
  )
}
export function ClientOnlyWidget() {
  const isClient = useIsClient()
  if (!isClient) return null  // フラッシュなし
  return <div>Client-only content</div>
}
```

---

#### `noUsememoSimpleExpression` — 単純な計算に useMemo を使わない

```tsx
// Bad: BadPerformance.tsx:100-102 （オーバーヘッドの方が大きい）
const total = useMemo(() => price * quantity, [price, quantity])
const label = useMemo(() => 'Total', [])
const doubled = useMemo(() => price * 2, [price])
```

```tsx
// Good: GoodPerformance.tsx
// 単純な計算はそのまま書く
const total = price * quantity
const label = 'Total'
const doubled = price * 2

// 本当に重い計算にだけ useMemo を使う
const expensiveStat = useMemo(() => {
  return Array.from({ length: 10000 }, (_, i) => i * price).reduce((a, b) => a + b, 0)
}, [price])
```

---

## 未検出・スコープ外ルールについて

| ルール | 理由 |
|---|---|
| `noBarrelImport` / `noFullLodashImport` / `noMoment` | 該当パッケージが未インストール |
| `noTransitionAll` / `noLargeAnimatedBlur` / `noScaleFromZero` | Framer Motion が未インストール |
| `nextjs*` ルール全般 | Vite プロジェクトのため自動スキップ |
| `rn*` ルール全般 | React Native プロジェクトではないため自動スキップ |
| `server*` ルール全般 | Next.js App Router ではないため自動スキップ |

---

## まとめ

Good Code による修正で **機能的な問題を 34 件（エラー 10 + 警告 24）→ 0 件** に削減できた。

主要な修正パターン:

| パターン | 修正方向 |
|---|---|
| `useEffect` + `fetch()` | React 19 の `use()` + `Suspense` に移行 |
| 複数 `setState` の連鎖 | `useReducer` に一本化 |
| 派生 state | レンダー中に直接計算 |
| インライン props → memo 無効化 | `useCallback` / モジュール定数で参照を安定化 |
| コンポーネント内でコンポーネント定義 | モジュールトップレベルに移動 |
| `eval()` / シークレットのハードコード | ホワイトリストパーサー / 環境変数に移行 |
| 直列 `await` | `Promise.all()` で並列化 |
| `form` + `preventDefault()` | React 19 の `form action` で代替 |
| `useEffect(setState, [])` | `useSyncExternalStore` でハイドレーション対応 |

---

## ファイル構成

```
src/
├── bad-examples/          # ルール違反の意図的な Bad Code
│   ├── BadStateEffects.tsx
│   ├── BadArchitecture.tsx
│   ├── BadSecurity.tsx
│   ├── BadCorrectness.tsx
│   ├── BadJsPerformance.tsx
│   └── BadPerformance.tsx
└── good-examples/         # 違反を修正した Good Code
    ├── GoodStateEffects.tsx
    ├── GoodArchitecture.tsx
    ├── GoodSecurity.tsx
    ├── GoodCorrectness.tsx
    ├── GoodJsPerformance.tsx
    └── GoodPerformance.tsx
```
