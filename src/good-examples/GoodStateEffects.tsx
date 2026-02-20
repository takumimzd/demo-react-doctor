/**
 * GOOD CODE: 状態管理とエフェクトの修正版
 *
 * 修正内容:
 *  - noFetchInEffect        → React 19 の use() + Suspense でデータフェッチ（全箇所）
 *  - noDerivedStateEffect   → レンダー中に直接計算
 *  - noCascadingSetState    → useReducer に一本化（fetch も use() に移行）
 *  - preferUseReducer       → 6個の useState を useReducer に置き換え
 *  - rerenderFunctionalSetstate → 関数型更新 prev => prev + 1 を使用
 *  - rerenderDependencies   → 依存配列にはプリミティブ値のみ渡す
 */

import { useState, useReducer, use, Suspense } from 'react'

// ================================================================
// 修正 1: noFetchInEffect — React 19 の use() + Suspense でフェッチ
// ================================================================
type User = { id: number; name: string }

// Promise 生成はコンポーネント外で行い、参照を安定させる
const usersPromise: Promise<User[]> = fetch('/api/users').then((res) => {
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
})

function UserListContent() {
  // useEffect + setState ではなく use() で直接 Promise を消費する
  const users = use(usersPromise)
  return (
    <ul>
      {users.map((u) => (
        <li key={u.id}>{u.name}</li>
      ))}
    </ul>
  )
}

export function UserList() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <UserListContent />
    </Suspense>
  )
}

// ================================================================
// 修正 2: noDerivedStateEffect — レンダー中に直接計算
// ================================================================
export function FullNameDisplay({
  firstName,
  lastName,
}: {
  firstName: string
  lastName: string
}) {
  // useEffect + setState を使わず、レンダー中に直接計算する
  const fullName = firstName + ' ' + lastName
  return <p>{fullName}</p>
}

// ================================================================
// 修正 3: noCascadingSetState — useReducer + use() でフェッチも移行
// ================================================================

// id ごとに Promise をキャッシュするシンプルなストア
const dataCache = new Map<number, Promise<unknown>>()

function getDataPromise(id: number): Promise<unknown> {
  if (!dataCache.has(id)) {
    dataCache.set(
      id,
      fetch(`/api/data/${id}`).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
    )
  }
  return dataCache.get(id)!
}

function DataLoaderContent({ id }: { id: number }) {
  // useEffect + setState を排除。use() で直接 Promise を解決する
  const data = use(getDataPromise(id))
  return <pre>{JSON.stringify(data)}</pre>
}

export function DataLoader({ id }: { id: number }) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <DataLoaderContent id={id} />
    </Suspense>
  )
}

// ================================================================
// 修正 4: preferUseReducer — useReducer で 6 個の useState を置き換え
// ================================================================
type FormState = {
  name: string
  email: string
  password: string
  isLoading: boolean
  error: string | null
  success: boolean
}

type FormAction =
  | { type: 'SET_FIELD'; field: 'name' | 'email' | 'password'; value: string }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_ERROR'; error: string }

const initialFormState: FormState = {
  name: '',
  email: '',
  password: '',
  isLoading: false,
  error: null,
  success: false,
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    case 'SUBMIT_START':
      return { ...state, isLoading: true, error: null }
    case 'SUBMIT_SUCCESS':
      return { ...state, isLoading: false, success: true }
    case 'SUBMIT_ERROR':
      return { ...state, isLoading: false, error: action.error }
    default:
      return state
  }
}

export function RegistrationForm() {
  const [state, dispatch] = useReducer(formReducer, initialFormState)

  // React 19 の form action で preventDefault() も不要
  function submitRegistration(formData: FormData) {
    dispatch({ type: 'SUBMIT_START' })
    console.log('Submitting:', Object.fromEntries(formData))
    setTimeout(() => dispatch({ type: 'SUBMIT_SUCCESS' }), 1000)
  }

  return (
    <form action={submitRegistration}>
      <input
        name="name"
        value={state.name}
        onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'name', value: e.target.value })}
        placeholder="Name"
      />
      <input
        name="email"
        value={state.email}
        onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'email', value: e.target.value })}
        placeholder="Email"
      />
      <input
        name="password"
        value={state.password}
        onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'password', value: e.target.value })}
        type="password"
      />
      {state.error && <p>{state.error}</p>}
      {state.success && <p>Success!</p>}
      <button disabled={state.isLoading}>Submit</button>
    </form>
  )
}

// ================================================================
// 修正 5: rerenderFunctionalSetstate — 関数型更新を使う
// ================================================================
export function Counter() {
  const [count, setCount] = useState(0)
  const [score, setScore] = useState(0)

  return (
    <div>
      {/* prev を使った関数型更新で最新値を確実に参照 */}
      <button onClick={() => setCount((prev) => prev + 1)}>Count: {count}</button>
      <button onClick={() => setScore((prev) => prev - 1)}>Score: {score}</button>
    </div>
  )
}

// ================================================================
// 修正 6: rerenderDependencies — プリミティブ値のみ依存配列に渡す
//         + noArrayIndexAsKey   — 文字列値を key として使用
// ================================================================
const itemsCache = new Map<string, Promise<string[]>>()

function getItemsPromise(userId: string): Promise<string[]> {
  if (!itemsCache.has(userId)) {
    itemsCache.set(
      userId,
      fetch(`/api/items?user=${userId}`).then((res) => res.json())
    )
  }
  return itemsCache.get(userId)!
}

function FilteredListContent({ userId }: { userId: string }) {
  const items = use(getItemsPromise(userId))
  return (
    <ul>
      {/* 文字列値が一意の場合は文字列自体を key にする（index は使わない） */}
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export function FilteredList({ userId }: { userId: string }) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <FilteredListContent userId={userId} />
    </Suspense>
  )
}
