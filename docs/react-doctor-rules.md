# react-doctor ルール詳細ガイド

Bad / Good コード例つき完全リファレンス。

> **リポジトリ:** https://github.com/millionco/react-doctor

---

## 目次

1. [状態管理とエフェクト](#1-状態管理とエフェクト-state-and-effects)
2. [パフォーマンス](#2-パフォーマンス-performance)
3. [アーキテクチャ](#3-アーキテクチャ-architecture)
4. [バンドルサイズ](#4-バンドルサイズ-bundle-size)
5. [セキュリティ](#5-セキュリティ-security)
6. [正確性](#6-正確性-correctness)
7. [JavaScript パフォーマンス](#7-javascript-パフォーマンス-js-performance)
8. [Next.js](#8-nextjs)
9. [React Native](#9-react-native)
10. [サーバー](#10-サーバー-server)
11. [クライアント](#11-クライアント-client)
12. [閾値・定数サマリー](#閾値定数サマリー)

---

## 1. 状態管理とエフェクト (state-and-effects)

### `noDerivedStateEffect` — 派生 state を useEffect で更新しない

依存値から計算できる値をわざわざ `useEffect` + `setState` で管理するパターンを禁止します。レンダーが余分に走り、コードが複雑になります。

```tsx
// Bad
const [fullName, setFullName] = useState('');
useEffect(() => {
  setFullName(firstName + ' ' + lastName); // 派生値を effect で更新している
}, [firstName, lastName]);

// props 変化時の state リセットも同様
const [value, setValue] = useState('');
useEffect(() => {
  setValue('');
}, [userId]);
```

```tsx
// Good
// レンダー中に直接計算する
const fullName = firstName + ' ' + lastName;

// state リセットは key prop を使う
<UserForm key={userId} />
```

---

### `noFetchInEffect` — useEffect 内で fetch() しない

`useEffect` 内の `fetch()` はウォーターフォール問題・競合状態・開発環境での二重実行など多くの問題を引き起こします。

```tsx
// Bad
useEffect(() => {
  fetch('/api/users')
    .then(res => res.json())
    .then(data => setUsers(data));
}, []);
```

```tsx
// Good
// react-query を使う
const { data: users } = useQuery(['users'], () =>
  fetch('/api/users').then(res => res.json())
);

// または Server Component でフェッチする
async function UserList() {
  const users = await fetchUsers();
  return <ul>{users.map(u => <li key={u.id}>{u.name}</li>)}</ul>;
}
```

---

### `noCascadingSetState` — useEffect 内で setState を連鎖させない

1 つの `useEffect` 内で **3 回以上** `setState` を呼ぶと、複数回の再レンダーが発生します。

```tsx
// Bad
useEffect(() => {
  setLoading(true);
  setError(null);
  setData(null); // この時点で 3回目 → 閾値超え
  fetchData().then(data => {
    setLoading(false);
    setData(data);
  });
}, []);
```

```tsx
// Good — useReducer でまとめる
const [state, dispatch] = useReducer(reducer, initialState);

useEffect(() => {
  dispatch({ type: 'FETCH_START' });
  fetchData().then(data =>
    dispatch({ type: 'FETCH_SUCCESS', data })
  );
}, []);
```

---

### `noEffectEventHandler` — useEffect をイベントハンドラとして使わない

`isSubmitted` のような state 変化を監視して副作用を発火させるパターンは、イベントハンドラで直接書くべきです。

```tsx
// Bad
useEffect(() => {
  if (isSubmitted) {
    submitForm();
  }
}, [isSubmitted]);
```

```tsx
// Good
const handleSubmit = () => {
  submitForm();
};
<button onClick={handleSubmit}>Submit</button>
```

---

### `noDerivedUseState` — props で初期化した useState を使わない

props から直接 `useState` を初期化すると、その後 props が変化しても state は更新されません（"stale closure" 問題）。

```tsx
// Bad
function UserCard({ name }) {
  const [displayName, setDisplayName] = useState(name); // props を初期値にしている
  return <div>{displayName}</div>;
}
```

```tsx
// Good
function UserCard({ name }) {
  return <div>{name}</div>; // props を直接使う
}

// 派生した state がどうしても必要な場合は key prop でリセット
<UserCard key={userId} name={name} />
```

---

### `preferUseReducer` — 関連する useState が多い場合は useReducer を使う

コンポーネント内に **5 個以上** の `useState` があると、状態の更新ロジックが分散して保守しづらくなります。

```tsx
// Bad — useState が 6個
function Form() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
}
```

```tsx
// Good
type FormState = {
  name: string;
  email: string;
  password: string;
  isLoading: boolean;
  error: string | null;
  success: boolean;
};

const [state, dispatch] = useReducer(formReducer, initialState);
```

---

### `rerenderLazyStateInit` — useState の初期化に関数呼び出しを直接渡さない

`useState(expensiveInit())` は**毎レンダーで** `expensiveInit()` が実行されます。

```tsx
// Bad
const [data, setData] = useState(parseData(rawData)); // 毎レンダーで実行される
```

```tsx
// Good — 関数を渡す（lazy initialization）
const [data, setData] = useState(() => parseData(rawData)); // 初回のみ実行
```

---

### `rerenderFunctionalSetstate` — setState に古い値を直接参照しない

`setState(count + 1)` はクロージャが古い `count` を参照する危険があります。

```tsx
// Bad
setCount(count + 1); // 古い count を参照する可能性
setScore(score - 1);
```

```tsx
// Good — 関数型更新を使う
setCount(prev => prev + 1);
setScore(prev => prev - 1);
```

---

### `rerenderDependencies` — 依存配列にオブジェクト・配列リテラルを渡さない

オブジェクトリテラルや配列リテラルはレンダーごとに**新しい参照**が生成されるため、フックが毎回発火します。

```tsx
// Bad
useEffect(() => {
  fetchData(options);
}, [{ id: userId }]); // 毎レンダーで新オブジェクトが生成される

useMemo(() => compute(), [[a, b]]); // 毎レンダーで新配列が生成される
```

```tsx
// Good — プリミティブ値を依存配列に渡す
useEffect(() => {
  fetchData({ id: userId });
}, [userId]);
```

---

## 2. パフォーマンス (performance)

### `noInlinePropOnMemoComponent` — memo コンポーネントにインライン props を渡さない

`memo()` でラップしていても、インライン関数・オブジェクト・配列・JSX を props に渡すと毎レンダーで参照が変わり、メモ化が無効になります。

```tsx
// Bad
const Button = memo(({ onClick, style }) => (
  <button style={style} onClick={onClick} />
));

// 親コンポーネントで毎レンダー新しい参照が生成される
<Button
  onClick={() => handleClick()} // 毎回新しい関数
  style={{ color: 'red' }}      // 毎回新しいオブジェクト
/>
```

```tsx
// Good
const handleButtonClick = useCallback(() => handleClick(), []);
const buttonStyle = useMemo(() => ({ color: 'red' }), []);

<Button onClick={handleButtonClick} style={buttonStyle} />
```

---

### `noUsememoSimpleExpression` — 単純な式に useMemo を使わない

プリミティブ演算や定数は `useMemo` のオーバーヘッドの方が大きいです。

```tsx
// Bad
const value = useMemo(() => a + b, [a, b]); // 単純な加算
const label = useMemo(() => 'Hello', []);   // 定数
const doubled = useMemo(() => num * 2, [num]);
```

```tsx
// Good
const value = a + b;
const label = 'Hello';
const doubled = num * 2;
```

---

### `noLayoutPropertyAnimation` — レイアウトプロパティをアニメーションしない

`width`・`height`・`margin`・`padding` などをアニメーションさせると毎フレームでレイアウト再計算が発生します。

```tsx
// Bad (Framer Motion)
<motion.div animate={{ width: 200, height: 100 }} />
```

```tsx
// Good — transform または layout prop を使う
<motion.div animate={{ scaleX: 1.2 }} layout />
```

---

### `noTransitionAll` — `transition: all` を使わない

`all` は不要なプロパティまでアニメーションさせてしまいます。

```tsx
// Bad
<div style={{ transition: 'all 0.3s ease' }} />
```

```tsx
// Good — 必要なプロパティだけ指定する
<div style={{ transition: 'opacity 0.3s ease, transform 0.3s ease' }} />
```

---

### `noLargeAnimatedBlur` — 大きな blur 値をアニメーションしない

`blur()` が **10px** を超えるとGPU コストが非常に高くなります。

```tsx
// Bad
<motion.div animate={{ filter: 'blur(20px)' }} />
```

```tsx
// Good — 小さな blur 値に抑える
<motion.div animate={{ filter: 'blur(4px)' }} />
```

---

### `noScaleFromZero` — scale: 0 からアニメーションしない

`scale: 0` → `scale: 1` のアニメーションは不自然に見え、`scale: 0.95` + `opacity: 0` の組み合わせの方が自然です。

```tsx
// Bad
<motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} />
```

```tsx
// Good
<motion.div
  initial={{ scale: 0.95, opacity: 0 }}
  animate={{ scale: 1, opacity: 1 }}
/>
```

---

### `noPermanentWillChange` — will-change を常時設定しない

`will-change` を常時設定すると GPU メモリを常に占有します。アニメーション中のみ動的に適用すべきです。

```tsx
// Bad
<div style={{ willChange: 'transform' }} />
```

```tsx
// Good — アニメーション開始時に追加・終了時に削除する
element.style.willChange = 'transform'; // アニメーション前
// アニメーション終了後
element.style.willChange = 'auto';
```

---

### `rerenderMemoWithDefaultValue` — デフォルト値に {} や [] を直接書かない

デフォルト値に `{}` や `[]` を直接書くと、毎レンダーで新しい参照が生成されます。

```tsx
// Bad
function Table({ rows = [], options = {} }) {
  // rows と options は毎レンダーで新しい参照
}
```

```tsx
// Good — モジュールレベルの定数として定義する
const DEFAULT_ROWS: Row[] = [];
const DEFAULT_OPTIONS: Options = {};

function Table({ rows = DEFAULT_ROWS, options = DEFAULT_OPTIONS }) {
  // 同じ参照が使いまわされる
}
```

---

### `renderingAnimateSvgWrapper` — SVG に直接アニメーションを付けない

`<svg>` タグは `motion` props に対応していません。ラッパー要素でアニメーションさせます。

```tsx
// Bad
<svg animate={{ opacity: 1 }} initial={{ opacity: 0 }} />
```

```tsx
// Good
<motion.div animate={{ opacity: 1 }} initial={{ opacity: 0 }}>
  <svg />
</motion.div>
```

---

### `renderingUsetransitionLoading` — ローディング状態に useTransition を検討する

`isLoading` / `isPending` 系の state を `useState(false)` で管理している場合、`useTransition` でより良い UX を実現できます。

```tsx
// Bad
const [isLoading, setIsLoading] = useState(false);

const handleClick = async () => {
  setIsLoading(true);
  await doSomething();
  setIsLoading(false);
};
```

```tsx
// Good
const [isPending, startTransition] = useTransition();

const handleClick = () => {
  startTransition(async () => {
    await doSomething();
  });
};
```

---

### `renderingHydrationNoFlicker` — マウント時の useEffect(setState, []) でフラッシュしない

`useEffect` + `setState` でハイドレーション後に状態を変更するパターンは、ハイドレーション不一致（フラッシュ）を引き起こします。

```tsx
// Bad
const [isMounted, setIsMounted] = useState(false);
useEffect(() => {
  setIsMounted(true); // ハイドレーション後に再レンダーが走る
}, []);

if (!isMounted) return null;
```

```tsx
// Good — useSyncExternalStore を使う
import { useSyncExternalStore } from 'react';

const useIsClient = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false // サーバー側は false
  );
```

---

## 3. アーキテクチャ (architecture)

### `noGenericHandlerNames` — 汎用ハンドラ名を使わない

`handleClick` のような名前は「何をするのか」を伝えません。

```tsx
// Bad
<button onClick={handleClick}>Submit</button>
<input onChange={handleChange} />
<form onSubmit={handleSubmit} />
```

```tsx
// Good — 「何をするか」を名前に込める
<button onClick={submitForm}>Submit</button>
<input onChange={updateEmail} />
<form onSubmit={createAccount} />
```

---

### `noGiantComponent` — 300 行超のコンポーネントを作らない

300 行を超えるコンポーネントは、責務が多すぎるサインです。

```tsx
// Bad
function Dashboard() {
  // ... 400行以上のコードが続く
  // state が 10個、useEffect が 5個...
}
```

```tsx
// Good — 責務ごとに分割する
function Dashboard() {
  return (
    <>
      <DashboardHeader />
      <DashboardSidebar />
      <DashboardContent />
    </>
  );
}
```

---

### `noRenderInRender` — JSX 内でインライン render 関数を呼ばない

JSX の中で `renderItem()` のような関数を呼ぶパターンは、コンポーネントとして抽出すべきです。

```tsx
// Bad
function Parent() {
  const renderItem = (item: Item) => (
    <li key={item.id}>{item.name}</li>
  );
  return <ul>{items.map(renderItem)}</ul>;
}
```

```tsx
// Good — 独立したコンポーネントとして抽出する
function ListItem({ item }: { item: Item }) {
  return <li>{item.name}</li>;
}

function Parent() {
  return (
    <ul>
      {items.map(item => <ListItem key={item.id} item={item} />)}
    </ul>
  );
}
```

---

### `noNestedComponentDefinition` — コンポーネント内でコンポーネントを定義しない

親コンポーネント内で子コンポーネントを定義すると、毎レンダーで**新しいコンポーネント型**が生成されて state がリセットされます。

```tsx
// Bad
function Parent() {
  // 毎レンダーで Child の新しい型が生成される
  function Child() {
    const [count, setCount] = useState(0); // 毎回リセット！
    return <div onClick={() => setCount(c => c + 1)}>{count}</div>;
  }
  return <Child />;
}
```

```tsx
// Good — モジュールのトップレベルに定義する
function Child() {
  const [count, setCount] = useState(0);
  return <div onClick={() => setCount(c => c + 1)}>{count}</div>;
}

function Parent() {
  return <Child />;
}
```

---

## 4. バンドルサイズ (bundle-size)

### `noBarrelImport` — バレルファイルからインポートしない

`index.ts` 経由のインポートは tree-shaking が効かず、不要なコードまでバンドルに含まれます。

```tsx
// Bad
import { Button } from './components/index';
import { utils } from '../utils/index.js';
import { formatDate } from '../utils'; // index を暗黙的に参照
```

```tsx
// Good — ファイルを直接指定する
import { Button } from './components/Button';
import { formatDate } from '../utils/formatDate';
```

---

### `noFullLodashImport` — lodash を丸ごとインポートしない

`lodash` 全体インポートは **70KB+** をバンドルに含めます。

```tsx
// Bad
import _ from 'lodash';
import { debounce } from 'lodash'; // これも全体が含まれる
```

```tsx
// Good — 個別のサブモジュールをインポートする
import debounce from 'lodash/debounce';
import throttle from 'lodash/throttle';
```

---

### `noMoment` — moment.js を使わない

`moment.js` は **300KB+** のバンドルサイズを持ちます。

```tsx
// Bad
import moment from 'moment';
const formatted = moment(date).format('YYYY-MM-DD');
```

```tsx
// Good
import { format } from 'date-fns';         // ~13KB（必要な関数だけ）
import dayjs from 'dayjs';                  // ~7KB
const formatted = format(date, 'yyyy-MM-dd');
```

---

### `preferDynamicImport` — 重いライブラリは動的インポートにする

Chart.js、Monaco Editor、Three.js などの重いライブラリは初期バンドルに含めず、遅延ロードします。

```tsx
// Bad
import Chart from 'chart.js';
import { Editor } from 'monaco-editor';
```

```tsx
// Good — React.lazy で遅延ロードする
const Chart = React.lazy(() => import('chart.js'));

// Next.js では dynamic を使う
import dynamic from 'next/dynamic';
const Editor = dynamic(() => import('monaco-editor'), { ssr: false });
```

---

### `useLazyMotion` — framer-motion は LazyMotion で読み込む

`motion` コンポーネントを通常通りインポートすると全機能が含まれます。`LazyMotion` + `m` で約 30KB 削減できます。

```tsx
// Bad
import { motion } from 'framer-motion';
<motion.div animate={{ opacity: 1 }} />
```

```tsx
// Good
import { LazyMotion, domAnimation, m } from 'framer-motion';

<LazyMotion features={domAnimation}>
  <m.div animate={{ opacity: 1 }} />
</LazyMotion>
```

---

### `noUndeferredThirdParty` — script タグには defer/async を付ける

`defer` / `async` のない `<script>` は HTML のパースをブロックして初期表示を遅らせます。

```tsx
// Bad
<script src="https://cdn.example.com/lib.js" />
```

```tsx
// Good
<script src="https://cdn.example.com/lib.js" defer />
// または
<script src="https://cdn.example.com/lib.js" async />
```

---

## 5. セキュリティ (security)

### `noEval` — eval() と同等の機能を使わない

`eval()` や `new Function()` は XSS の主要な攻撃経路です。

```tsx
// Bad
eval('alert("xss")');
new Function('return 1 + 1')();
setTimeout('doSomething()', 1000);   // 文字列引数
setInterval('refresh()', 5000);      // 文字列引数
```

```tsx
// Good
const result = 1 + 1;
setTimeout(() => doSomething(), 1000);
setInterval(() => refresh(), 5000);
```

---

### `noSecretsInClientCode` — クライアントコードにシークレットをハードコードしない

Stripe・AWS・GitHub・OpenAI などのキーパターンと `api_key`・`secret`・`token` を含む変数名を検出します。

```tsx
// Bad
const API_KEY = 'sk-live-abcdef1234567890';
const AWS_SECRET = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
const githubToken = 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx';
```

```tsx
// Good — 環境変数を使う
const apiKey = process.env.NEXT_PUBLIC_API_KEY;
const awsSecret = process.env.AWS_SECRET_ACCESS_KEY;
```

---

## 6. 正確性 (correctness)

### `noArrayIndexAsKey` — 配列インデックスを key に使わない

インデックスを `key` にすると、リストの並べ替えや削除時に誤った DOM の再利用が起き、表示バグや state の混在が発生します。

```tsx
// Bad
items.map((item, index) => <li key={index}>{item.name}</li>)
items.map((item, i) => <li key={`item-${i}`}>{item.name}</li>)
```

```tsx
// Good — ユニークな ID を使う
items.map(item => <li key={item.id}>{item.name}</li>)
```

---

### `noPreventDefault` — フォーム/リンクで preventDefault() を使わない

`preventDefault()` は Progressive Enhancement を壊します。Next.js や Remix の仕組みを活用します。

```tsx
// Bad
<form onSubmit={(e) => {
  e.preventDefault();
  handleSubmit();
}} />

<a href="/page" onClick={(e) => {
  e.preventDefault();
  navigate('/page');
}} />
```

```tsx
// Good
// Server Action を使う（JavaScript 無効でも動作する）
<form action={serverAction} />

// Link コンポーネントを使う
<Link href="/page">クリック</Link>
```

---

### `renderingConditionalRender` — .length で条件付きレンダリングしない

`array.length && <JSX>` は `length` が `0` のとき `0` が画面に表示されるバグがあります。

```tsx
// Bad
{items.length && <ItemList items={items} />}
// items が空配列のとき "0" が表示される
```

```tsx
// Good
{items.length > 0 && <ItemList items={items} />}
{Boolean(items.length) && <ItemList items={items} />}
{items.length ? <ItemList items={items} /> : null}
```

---

## 7. JavaScript パフォーマンス (js-performance)

### `jsCombineIterations` — filter + map の二重イテレーションを避ける

`.filter().map()` は配列を 2 回走査します。`reduce` で 1 回にまとめます。

```tsx
// Bad — O(2n)
const activeNames = items
  .filter(x => x.active)
  .map(x => x.name);
```

```tsx
// Good — O(n)
const activeNames = items.reduce<string[]>((acc, x) => {
  if (x.active) acc.push(x.name);
  return acc;
}, []);
```

---

### `jsTosortedImmutable` — [...arr].sort() を toSorted() に置き換える

ES2023 の `toSorted()` は元の配列を変更せず、コードも簡潔になります。

```tsx
// Bad
const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));
```

```tsx
// Good (ES2023 / Node 20+)
const sorted = items.toSorted((a, b) => a.name.localeCompare(b.name));
```

---

### `jsHoistRegexp` — ループ内で new RegExp() を生成しない

ループのたびに `RegExp` オブジェクトが生成されます。ループ外に移動します。

```tsx
// Bad
for (const item of items) {
  if (new RegExp(pattern).test(item)) { // 毎ループで生成
    process(item);
  }
}
```

```tsx
// Good — ループ外に移動する
const re = new RegExp(pattern);
for (const item of items) {
  if (re.test(item)) {
    process(item);
  }
}
```

---

### `jsMinMaxLoop` — ソートで最小値・最大値を取得しない

`array.sort()[0]` は O(n log n) です。`Math.min()/max()` で O(n) で取得できます。

```tsx
// Bad — O(n log n)
const min = nums.sort((a, b) => a - b)[0];
const max = nums.sort((a, b) => b - a)[0];
```

```tsx
// Good — O(n)
const min = Math.min(...nums);
const max = Math.max(...nums);
```

---

### `jsSetMapLookups` — ループ内で array.includes() を使わない

`array.includes()` は O(n) のため、ループ内で使うと全体が O(n²) になります。

```tsx
// Bad — O(n²)
for (const item of items) {
  if (allowList.includes(item.id)) {
    process(item);
  }
}
```

```tsx
// Good — Set で O(n) に改善
const allowSet = new Set(allowList);
for (const item of items) {
  if (allowSet.has(item.id)) { // O(1)
    process(item);
  }
}
```

---

### `jsBatchDomCss` — style の個別代入をまとめる

style プロパティへの複数の個別代入は複数回のリフローを引き起こします。

```tsx
// Bad — 3回リフローが発生する可能性
element.style.width = '100px';
element.style.height = '50px';
element.style.color = 'red';
```

```tsx
// Good — cssText でまとめて適用する
element.style.cssText = 'width: 100px; height: 50px; color: red;';
// または classList でクラスを切り替える
element.classList.add('expanded');
```

---

### `jsIndexMaps` — ループ内で array.find() を使わない

ループ内の `array.find()` は O(n×m) になります。事前に `Map` を構築して O(n) にします。

```tsx
// Bad — O(n×m)
for (const order of orders) {
  const user = users.find(u => u.id === order.userId);
  process(order, user);
}
```

```tsx
// Good — O(n + m)
const userMap = new Map(users.map(u => [u.id, u])); // O(m) で構築
for (const order of orders) {
  const user = userMap.get(order.userId); // O(1)
  process(order, user);
}
```

---

### `jsCacheStorage` — localStorage を同じキーで複数回読まない

`localStorage.getItem()` は毎回 IO が発生します。一度読んで変数にキャッシュします。

```tsx
// Bad — 同じキーを 2回読んでいる
const name = localStorage.getItem('user-name');
// ... 後で
const displayName = localStorage.getItem('user-name'); // 2回目
```

```tsx
// Good — 1回読んで変数にキャッシュする
const userName = localStorage.getItem('user-name');
const name = userName;
const displayName = userName;
```

---

### `jsEarlyExit` — 深いネストは早期リターンで解消する

3 段以上のネストした `if` 文は早期リターンで平坦化します。

```tsx
// Bad
if (isLoggedIn) {
  if (hasPermission) {
    if (isActive) {
      doSomething();
    }
  }
}
```

```tsx
// Good
if (!isLoggedIn) return;
if (!hasPermission) return;
if (!isActive) return;

doSomething();
```

---

### `asyncParallel` — 独立した await は Promise.all でまとめる

3 つ以上の連続した独立 `await` は直列実行になり、合計待ち時間が伸びます。

```tsx
// Bad — 直列実行（合計 = A + B + C の時間）
const user = await getUser(id);
const posts = await getPosts(id);
const comments = await getComments(id);
```

```tsx
// Good — 並列実行（合計 = max(A, B, C) の時間）
const [user, posts, comments] = await Promise.all([
  getUser(id),
  getPosts(id),
  getComments(id),
]);
```

---

## 8. Next.js

### `nextjsNoImgElement` — img タグではなく next/image を使う

```tsx
// Bad
<img src="/photo.jpg" alt="Photo" />
```

```tsx
// Good
import Image from 'next/image';
<Image src="/photo.jpg" alt="Photo" width={800} height={600} />
```

---

### `nextjsAsyncClientComponent` — クライアントコンポーネントを async にしない

```tsx
// Bad
'use client';
async function MyComponent() {  // async は Client Component で使えない
  const data = await fetch('/api/data');
  return <div>{data}</div>;
}
```

```tsx
// Good — データ取得はサーバーコンポーネントで行う
async function ServerComponent() {
  const data = await fetch('/api/data');
  return <ClientComponent data={data} />;
}
```

---

### `nextjsNoAElement` — 内部リンクに a タグを使わない

```tsx
// Bad
<a href="/about">About</a>
```

```tsx
// Good
import Link from 'next/link';
<Link href="/about">About</Link>
```

---

### `nextjsNoUseSearchParamsWithoutSuspense` — useSearchParams は Suspense で囲む

`useSearchParams()` を `Suspense` なしで使うと、ページ全体がクライアントサイドレンダリングにフォールバックします。

```tsx
// Bad
export default function Page() {
  const searchParams = useSearchParams(); // Suspense なし
  return <div>{searchParams.get('q')}</div>;
}
```

```tsx
// Good
function SearchContent() {
  const searchParams = useSearchParams();
  return <div>{searchParams.get('q')}</div>;
}

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SearchContent />
    </Suspense>
  );
}
```

---

### `nextjsNoClientFetchForServerData` — Client Component でページデータを fetch しない

```tsx
// Bad
'use client';
export default function Page() {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch('/api/data').then(res => res.json()).then(setData);
  }, []);
  return <div>{data?.title}</div>;
}
```

```tsx
// Good — Server Component でデータを取得して渡す
async function Page() {
  const data = await fetch('/api/data').then(res => res.json());
  return <ClientComponent data={data} />;
}
```

---

### `nextjsMissingMetadata` — ページファイルに metadata をエクスポートする

```tsx
// Bad — metadata がない
export default function Page() {
  return <main>...</main>;
}
```

```tsx
// Good
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Page',
  description: 'This is my page',
};

export default function Page() {
  return <main>...</main>;
}
```

---

### `nextjsNoClientSideRedirect` — useEffect 内でリダイレクトしない

```tsx
// Bad
'use client';
useEffect(() => {
  if (!isLoggedIn) {
    router.push('/login');
  }
}, [isLoggedIn]);
```

```tsx
// Good — Server Component または middleware でリダイレクトする
// app/page.tsx (Server Component)
import { redirect } from 'next/navigation';

export default async function Page() {
  const session = await getSession();
  if (!session) redirect('/login');
  return <main>...</main>;
}
```

---

### `nextjsNoRedirectInTryCatch` — try-catch 内で redirect() しない

`redirect()` は内部的に特殊なエラーをスローします。`catch` で捕捉されると機能しません。

```tsx
// Bad
try {
  redirect('/login'); // NEXT_REDIRECT エラーをスローするが catch される
} catch (e) {
  console.error(e); // redirect が機能しない
}
```

```tsx
// Good — try-catch の外で呼ぶ
if (!session) {
  redirect('/login');
}

try {
  await riskyOperation();
} catch (e) {
  console.error(e);
}
```

---

### `nextjsImageMissingSizes` — fill 付き Image に sizes を指定する

`sizes` がないとブラウザは最大サイズの画像をダウンロードします。

```tsx
// Bad
<Image fill src={src} alt="Photo" />
```

```tsx
// Good
<Image
  fill
  src={src}
  alt="Photo"
  sizes="(max-width: 768px) 100vw, 50vw"
/>
```

---

### `nextjsNoNativeScript` — ネイティブ script タグの代わりに next/script を使う

```tsx
// Bad
<script src="https://example.com/lib.js" />
```

```tsx
// Good
import Script from 'next/script';
<Script src="https://example.com/lib.js" strategy="lazyOnload" />
```

---

### `nextjsInlineScriptMissingId` — インライン Script に id を付ける

```tsx
// Bad
<Script>{`console.log('hello')`}</Script>
```

```tsx
// Good
<Script id="my-inline-script">{`console.log('hello')`}</Script>
```

---

### `nextjsNoFontLink` — Google Fonts は next/font で読み込む

`<link>` での Google Fonts 読み込みはレイアウトシフト（CLS）を引き起こします。`next/font` はフォントをセルフホスティングしてパフォーマンスを最適化します。

```tsx
// Bad
<link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet" />
```

```tsx
// Good
import { Inter } from 'next/font/google';
const inter = Inter({ subsets: ['latin'] });

export default function Layout({ children }) {
  return <html className={inter.className}>{children}</html>;
}
```

---

### `nextjsNoPolyfillScript` — CDN 経由のポリフィルを使わない

Next.js は 50 以上のポリフィルを自動で含んでいるため、CDN からのポリフィル読み込みは重複します。

```tsx
// Bad
<Script src="https://polyfill.io/v3/polyfill.min.js?features=Array.prototype.flat" />
```

---

### `nextjsNoSideEffectInGetHandler` — GET ハンドラーで副作用を起こさない

GET リクエストは冪等であるべきです。データ変更処理を GET に置くと CSRF リスクがあります。

```ts
// Bad
// app/api/delete/route.ts
export async function GET(req: Request) {
  await db.posts.delete({ where: { id: req.url } }); // GET で削除は危険
}
```

```ts
// Good
export async function DELETE(req: Request) {
  await db.posts.delete({ where: { id: req.url } });
}
```

---

## 9. React Native

### `rnNoRawText` — Text コンポーネントの外にテキストを書かない

React Native では `<Text>` 以外の要素にテキストを直接書くとクラッシュします。

```tsx
// Bad — クラッシュする
<View>Hello World</View>
<View>{"some text"}</View>
```

```tsx
// Good
<View>
  <Text>Hello World</Text>
</View>
```

---

### `rnNoDeprecatedModules` — 廃止されたモジュールをインポートしない

`AsyncStorage`、`NetInfo`、`Geolocation` など 14 種類のモジュールが `react-native` から削除されています。

```tsx
// Bad
import { AsyncStorage } from 'react-native';
import { NetInfo } from 'react-native';
```

```tsx
// Good
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
```

---

### `rnNoDimensionsGet` — Dimensions.get() の代わりに useWindowDimensions を使う

`Dimensions.get()` は画面回転時に自動更新されません。

```tsx
// Bad
import { Dimensions } from 'react-native';
const { width } = Dimensions.get('window');
```

```tsx
// Good
import { useWindowDimensions } from 'react-native';
function MyComponent() {
  const { width } = useWindowDimensions(); // 自動で更新される
}
```

---

### `rnNoInlineFlatlistRenderitem` — FlatList の renderItem をインラインで書かない

```tsx
// Bad
<FlatList
  data={items}
  renderItem={({ item }) => <ItemCard item={item} />}  // 毎レンダーで新しい参照
/>
```

```tsx
// Good
const renderItem = useCallback(
  ({ item }: { item: Item }) => <ItemCard item={item} />,
  []
);

<FlatList data={items} renderItem={renderItem} />
```

---

### `rnPreferReanimated` — react-native-reanimated を使う

`react-native` の `Animated` は JS スレッドで実行されてフレームドロップが起きやすいです。

```tsx
// Bad
import { Animated } from 'react-native';
```

```tsx
// Good — UI スレッドで実行されてスムーズ
import Animated from 'react-native-reanimated';
```

---

### `rnNoSingleElementStyleArray` — 単一要素のスタイル配列を使わない

要素が 1 つだけの配列スタイルは不要な配列アロケーションです。

```tsx
// Bad
<View style={[styles.container]} />
```

```tsx
// Good
<View style={styles.container} />
```

---

## 10. サーバー (server)

### `serverAuthActions` — Server Action の最初で認証チェックをする

Server Action は URL から直接呼び出せるため、必ず認証チェックを先頭 3 ステートメント以内に置きます。

```ts
// Bad
'use server';
export async function deletePost(id: string) {
  // 認証チェックなし！誰でも実行できる
  await db.posts.delete({ where: { id } });
}
```

```ts
// Good
'use server';
export async function deletePost(id: string) {
  const session = await getSession(); // 先頭で認証
  if (!session?.user) throw new Error('Unauthorized');

  await db.posts.delete({ where: { id } });
}
```

---

### `serverAfterNonblocking` — ログ・Analytics は after() で非同期に実行する

レスポンスを返した後に実行できる処理をレスポンス前に同期的に実行するとレイテンシが増加します。

```ts
// Bad
'use server';
export async function handleAction(data: FormData) {
  await db.save(data);
  console.log('saved');        // レスポンスをブロック
  analytics.track('save');     // レスポンスをブロック
}
```

```ts
// Good
'use server';
import { after } from 'next/server';

export async function handleAction(data: FormData) {
  await db.save(data);
  // レスポンス後に非同期で実行される
  after(() => {
    analytics.track('save');
  });
}
```

---

## 11. クライアント (client)

### `clientPassiveEventListeners` — スクロール系イベントに passive: true を付ける

`scroll`・`wheel`・`touchstart`・`touchmove` などに `{ passive: true }` がないと、ブラウザはスクロール前に JavaScript の完了を待ち、スクロールがカクつきます。

```tsx
// Bad
element.addEventListener('scroll', handleScroll);
element.addEventListener('wheel', handleWheel, { passive: false }); // 明示的に false も警告
element.addEventListener('touchstart', handleTouch);
```

```tsx
// Good
element.addEventListener('scroll', handleScroll, { passive: true });
element.addEventListener('wheel', handleWheel, { passive: true });
element.addEventListener('touchstart', handleTouch, { passive: true });
```

---

## 閾値・定数サマリー

| 定数名 | 値 | 対応ルール |
|---|---|---|
| `GIANT_COMPONENT_LINE_THRESHOLD` | 300 行 | `noGiantComponent` |
| `CASCADING_SET_STATE_THRESHOLD` | 3 回 | `noCascadingSetState` |
| `RELATED_USE_STATE_THRESHOLD` | 5 個 | `preferUseReducer` |
| `DEEP_NESTING_THRESHOLD` | 3 段 | `jsEarlyExit` |
| `DUPLICATE_STORAGE_READ_THRESHOLD` | 2 回 | `jsCacheStorage` |
| `SEQUENTIAL_AWAIT_THRESHOLD` | 3 個 | `asyncParallel` |
| `SECRET_MIN_LENGTH_CHARS` | 8 文字 | `noSecretsInClientCode` |
| `AUTH_CHECK_LOOKAHEAD_STATEMENTS` | 3 ステートメント | `serverAuthActions` |
| `LARGE_BLUR_THRESHOLD_PX` | 10px | `noLargeAnimatedBlur` |
