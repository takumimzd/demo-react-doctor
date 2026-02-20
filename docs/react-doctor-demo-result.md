# react-doctor 導入デモ — 診断結果レポート

## 実行環境

| 項目 | 情報 |
|---|---|
| **react-doctor バージョン** | 0.0.28 |
| **プロジェクト名** | demo-react-doctor |
| **フレームワーク** | Vite |
| **React バージョン** | ^19.2.0 |
| **言語** | TypeScript |
| **React Compiler** | 有効 |
| **実行時間** | 843ms |

---

## 実行コマンド

```bash
npx react-doctor . --yes --offline --verbose
```

---

## 診断結果サマリー

```
✗ 12 errors   ⚠ 31 warnings   across 7 files   in 843ms
```

> スコアは `--offline` フラグのため未算出（オンライン実行で 0〜100 のスコアが得られる）

---

## 作成した Bad Code ファイル一覧

| ファイル | 違反カテゴリ | 検出エラー | 検出警告 |
|---|---|---|---|
| `BadStateEffects.tsx` | 状態管理とエフェクト | 3 | 7 |
| `BadArchitecture.tsx` | アーキテクチャ | 2 | 1 |
| `BadSecurity.tsx` | セキュリティ | 3 | 0 |
| `BadCorrectness.tsx` | 正確性 | 0 | 4 |
| `BadJsPerformance.tsx` | JS パフォーマンス | 0 | 1 |
| `BadPerformance.tsx` | パフォーマンス | 2 | 7 |
| `BadBundleSize.tsx` | バンドルサイズ | 0 | 0 |

---

## エラー詳細（12件）

### `BadStateEffects.tsx`

#### E-1. `noFetchInEffect` — useEffect 内で fetch() している（3件）

- **行:** 21, 64, 135
- **メッセージ:** `fetch() inside useEffect — use a data fetching library (react-query, SWR) or server component`

```tsx
// 検出されたコード（21行目）
useEffect(() => {
  fetch('/api/users')
    .then((res) => res.json())
    .then((data) => setUsers(data))
}, [])
```

**修正方法:** `useQuery()` from @tanstack/react-query、`useSWR()`、または Server Component でフェッチする。

---

#### E-2. `noDerivedStateEffect` — 派生 state を useEffect で更新している（1件）

- **行:** 48
- **メッセージ:** `Derived state in useEffect — compute during render instead`

```tsx
// 検出されたコード（48行目）
useEffect(() => {
  setFullName(firstName + ' ' + lastName)
}, [firstName, lastName])
```

**修正方法:** `const fullName = firstName + ' ' + lastName` とレンダー中に直接計算する。

---

#### E-3. React Compiler 最適化不可 — setState synchronously within an effect（2件）

- **行:** 65（BadStateEffects.tsx）、88（BadPerformance.tsx）
- **カテゴリ:** React Compiler が検出

```tsx
// 検出されたコード（BadStateEffects.tsx:65）
useEffect(() => {
  setLoading(true)
  setError(null)
  setData(null)   // ← effect 内で同期的な setState が連鎖
  setTimestamp(Date.now())
  ...
}, [id])
```

---

### `BadArchitecture.tsx`

#### E-4. `noNestedComponentDefinition` — 親コンポーネント内でコンポーネントを定義（2件）

- **行:** 52, 65
- **メッセージ:** `Component "ItemBadge" defined inside "ItemDashboard" — creates new instance every render, destroying state`

```tsx
// 検出されたコード
export function ItemDashboard({ items }: { items: Item[] }) {
  function ItemBadge({ item }: { item: Item }) {  // ← 毎レンダーで新インスタンス
    const [hovered, setHovered] = useState(false)
    ...
  }
```

**修正方法:** `ItemBadge` をモジュールのトップレベルに移動する。

---

#### E-5. React Compiler 最適化不可 — useState in function expression（1件）

- **行:** 53
- **メッセージ:** `Cannot call useState within a function expression. (Rules of Hooks)`

---

### `BadSecurity.tsx`

#### E-6. `noSecretsInClientCode` — クライアントコードにシークレットをハードコード（2件）

- **行:** 13, 14
- **メッセージ:** `Possible hardcoded secret in "STRIPE_SECRET" — use environment variables instead`

```tsx
// 検出されたコード
const STRIPE_SECRET = 'sk_live_DEMO'  // ← 検出
const GITHUB_TOKEN = 'ghp_DEMO'  // ← 検出
```

**修正方法:** `process.env.STRIPE_SECRET_KEY` など環境変数に移動する。

---

#### E-7. React Compiler 最適化不可 — eval() の使用（1件）

- **行:** 40
- **メッセージ:** `Compilation Skipped: The 'eval' function is not supported`

```tsx
// 検出されたコード
const result = eval(expression)  // ← eval は React Compiler が解析不可
```

---

### `BadPerformance.tsx`

#### E-8. `noInlinePropOnMemoComponent` — memo コンポーネントにインライン props（2件）

- **行:** 42, 43
- **メッセージ:** `JSX attribute values should not contain functions created in the same scope — ExpensiveChart is wrapped in memo(), so new references cause unnecessary re-renders`

```tsx
// 検出されたコード
<ExpensiveChart
  data={data}
  onPointClick={(i) => setSelected(i)}      // ← 毎レンダーで新関数
  style={{ border: '1px solid gray' }}       // ← 毎レンダーで新オブジェクト
/>
```

---

## 警告詳細（31件）

### `BadStateEffects.tsx`（7件）

| 行 | ルール | メッセージ |
|---|---|---|
| 64 | `noCascadingSetState` | `6 setState calls in a single useEffect — consider using useReducer or deriving state` |
| 85 | `preferUseReducer` | `Component "RegistrationForm" has 6 useState calls — consider useReducer for related state` |
| 103 | `noPreventDefault` | `preventDefault() on <form> onSubmit — form won't work without JavaScript` |
| 123 | `rerenderFunctionalSetstate` | `setCount(count + ...) — use functional update to avoid stale closures` |
| 124 | `rerenderFunctionalSetstate` | `setScore(score - ...) — use functional update to avoid stale closures` |
| 135 | `noArrayIndexAsKey` | `Array index "i" used as key — causes bugs when list is reordered or filtered` |
| 21, 64, 135 | `noFetchInEffect` | (エラーとしても計上) |

#### `noCascadingSetState` の検出例

```tsx
// 検出されたコード（64行目付近）
useEffect(() => {
  setLoading(true)    // 1回目
  setError(null)      // 2回目
  setData(null)       // 3回目 ← 閾値超え
  setTimestamp(Date.now())  // 4回目
  ...
}, [id])
```

#### `preferUseReducer` の検出例

```tsx
// 検出されたコード（85行目付近）
const [name, setName] = useState('')
const [email, setEmail] = useState('')
const [password, setPassword] = useState('')
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState<string | null>(null)
const [success, setSuccess] = useState(false)  // 6個目 ← 閾値超え
```

---

### `BadArchitecture.tsx`（1件）

| 行 | ルール | メッセージ |
|---|---|---|
| 102 | `noRenderInRender` | `Inline render function "renderHeader()" — extract to a separate component for proper reconciliation` |

```tsx
// 検出されたコード（102行目）
return (
  <section>
    {renderHeader()}  // ← JSX 内でインライン render 関数を呼んでいる
    ...
  </section>
)
```

---

### `BadCorrectness.tsx`（4件）

| 行 | ルール | メッセージ |
|---|---|---|
| 20 | `noArrayIndexAsKey` | `Array index "index" used as key` |
| 32 | `noArrayIndexAsKey` | `Array index "i" used as key` |
| 51 | `renderingConditionalRender` | `Conditional rendering with .length can render '0'` |
| 71 | `noPreventDefault` | `preventDefault() on <form> onSubmit` |

#### `renderingConditionalRender` の検出例

```tsx
// 検出されたコード（51行目）
{notifications.length && (  // ← 空配列のとき "0" が表示される
  <ul>...</ul>
)}
```

---

### `BadJsPerformance.tsx`（1件）

| 行 | ルール | メッセージ |
|---|---|---|
| 97 | `asyncParallel` | `3 sequential await statements that appear independent — use Promise.all() for parallel execution` |

```tsx
// 検出されたコード（97行目付近）
const user = await fetchUser(userId)       // 直列①
const posts = await fetchPosts(userId)     // 直列②
const comments = await fetchComments(userId)  // 直列③ ← 閾値超え
```

---

### `BadPerformance.tsx`（7件）

| 行 | ルール | メッセージ |
|---|---|---|
| 28 | `noArrayIndexAsKey` | `Array index "i" used as key` |
| 54, 55, 56 | `rerenderMemoWithDefaultValue` | `Default prop value [] creates a new array reference every render` |
| 66 | `noArrayIndexAsKey` | `Array index "i" used as key` |
| 87 | `renderingHydrationNoFlicker` | `useEffect(setState, []) on mount causes a flash` |
| 100, 101, 102 | `noUsememoSimpleExpression` | `useMemo wrapping a trivially cheap expression` |

#### `rerenderMemoWithDefaultValue` の検出例

```tsx
// 検出されたコード（54〜56行目）
export function DataTable({
  rows = [],       // ← 毎レンダーで新配列
  options = {},    // ← 毎レンダーで新オブジェクト
  headers = [],    // ← 毎レンダーで新配列
})
```

#### `noUsememoSimpleExpression` の検出例

```tsx
// 検出されたコード（100〜102行目）
const total = useMemo(() => price * quantity, [price, quantity])  // 単純な乗算
const label = useMemo(() => 'Total', [])                           // 定数
const doubled = useMemo(() => price * 2, [price])                  // 単純な乗算
```

---

### Knip (デッドコード) — 未使用ファイル（7件）

react-doctor は Knip を使ったデッドコード検出も実行します。今回作成した Bad Code ファイルはすべて他のファイルからインポートされていないため、**7ファイルすべてが「未使用ファイル」として検出**されました。

```
⚠ Unused file (7)
  src/bad-examples/BadArchitecture.tsx
  src/bad-examples/BadBundleSize.tsx
  src/bad-examples/BadCorrectness.tsx
  src/bad-examples/BadJsPerformance.tsx
  src/bad-examples/BadPerformance.tsx
  src/bad-examples/BadSecurity.tsx
  src/bad-examples/BadStateEffects.tsx
```

---

## 検出できなかったルール

以下のルールは今回の環境では検出されませんでした。

| ルール | 理由 |
|---|---|
| `noFullLodashImport` / `noMoment` | 実際に lodash/moment をインストールしていないため |
| `noBarrelImport` | 自作のバレルファイルが存在しないため |
| `noGenericHandlerNames` | 今回の実行で検出されず（ルールの適用条件が合わなかった可能性） |
| `noTransitionAll` / `noLargeAnimatedBlur` 等 | Framer Motion がインストールされていないため |
| `nextjs*` ルール | Next.js プロジェクトではないため自動スキップ |
| `rn*` ルール | React Native プロジェクトではないため自動スキップ |
| `server*` ルール | Next.js App Router ではないため自動スキップ |

---

## react-doctor 導入の感想・所見

### 良かった点

1. **ゼロコンフィグで即実行** — `npx react-doctor .` だけで動く。設定ファイル不要。
2. **フレームワークを自動検出** — Vite / Next.js / Remix などを判別してルールを切り替える。
3. **高速** — 843ms でプロジェクト全体をスキャン（Rust 製 oxlint を内部利用）。
4. **詳細なメッセージ** — なぜ悪いか・どう直すかまで出力してくれる。
5. **Knip による未使用コード検出** — インポートされていないファイルも自動検出。
6. **React Compiler との連携** — React Compiler が最適化できないコードパターンを検出できる。

### 注意点

- `--offline` フラグを付けるとスコアが算出されない（テレメトリと同時に送信される仕組みのため）。
- バンドルサイズ系のルール（`noMoment`、`noFullLodashImport` 等）は実際にパッケージをインストールしていないと検出されない。
- フレームワーク固有ルール（Next.js、React Native）はプロジェクトタイプを自動判定してスキップされる。

---

## ファイル構成

```
src/bad-examples/
├── BadStateEffects.tsx   — 状態管理とエフェクトの違反
├── BadArchitecture.tsx   — アーキテクチャの違反
├── BadSecurity.tsx       — セキュリティの違反
├── BadCorrectness.tsx    — 正確性の違反
├── BadJsPerformance.tsx  — JS パフォーマンスの違反
├── BadPerformance.tsx    — React パフォーマンスの違反
└── BadBundleSize.tsx     — バンドルサイズの違反（参考）
```
