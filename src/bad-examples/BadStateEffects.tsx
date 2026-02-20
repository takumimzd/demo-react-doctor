/**
 * BAD CODE: 状態管理とエフェクトのルール違反サンプル
 *
 * 違反ルール:
 *  - noFetchInEffect        : useEffect 内で fetch() している
 *  - noDerivedStateEffect   : 派生 state を useEffect で更新している
 *  - noCascadingSetState    : useEffect 内で 3+ 回 setState している
 *  - preferUseReducer       : useState が 5 個以上ある
 *  - rerenderFunctionalSetstate : setState(count + 1) で古い値を参照している
 *  - rerenderDependencies   : 依存配列にオブジェクトリテラルを渡している
 */

import { useState, useEffect } from 'react'

// ----------------------------------------------------------------
// 違反 1: noFetchInEffect — useEffect 内で fetch() している
// ----------------------------------------------------------------
export function UserList() {
  const [users, setUsers] = useState<{ id: number; name: string }[]>([])

  useEffect(() => {
    fetch('/api/users')
      .then((res) => res.json())
      .then((data) => setUsers(data))
  }, [])

  return (
    <ul>
      {users.map((u) => (
        <li key={u.id}>{u.name}</li>
      ))}
    </ul>
  )
}

// ----------------------------------------------------------------
// 違反 2: noDerivedStateEffect — 派生値を useEffect で更新している
// ----------------------------------------------------------------
export function FullNameDisplay({
  firstName,
  lastName,
}: {
  firstName: string
  lastName: string
}) {
  const [fullName, setFullName] = useState('')

  useEffect(() => {
    setFullName(firstName + ' ' + lastName)
  }, [firstName, lastName])

  return <p>{fullName}</p>
}

// ----------------------------------------------------------------
// 違反 3: noCascadingSetState — useEffect 内で 3+ 回 setState している
// ----------------------------------------------------------------
export function DataLoader({ id }: { id: number }) {
  const [data, setData] = useState<unknown>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timestamp, setTimestamp] = useState<number | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    setData(null)
    setTimestamp(Date.now())
    fetch(`/api/data/${id}`)
      .then((res) => res.json())
      .then((d) => {
        setData(d)
        setLoading(false)
      })
  }, [id])

  if (loading) return <p>Loading…</p>
  if (error) return <p>{error}</p>
  return <pre>{JSON.stringify(data)}</pre>
}

// ----------------------------------------------------------------
// 違反 4: preferUseReducer — useState が 6 個ある
// ----------------------------------------------------------------
export function RegistrationForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = () => {
    setIsLoading(true)
    setError(null)
    setTimeout(() => {
      setSuccess(true)
      setIsLoading(false)
    }, 1000)
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
      <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" />
      {error && <p>{error}</p>}
      {success && <p>Success!</p>}
      <button disabled={isLoading}>Submit</button>
    </form>
  )
}

// ----------------------------------------------------------------
// 違反 5: rerenderFunctionalSetstate — setState(count + 1) で古い値を参照
// ----------------------------------------------------------------
export function Counter() {
  const [count, setCount] = useState(0)
  const [score, setScore] = useState(0)

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <button onClick={() => setScore(score - 1)}>Score: {score}</button>
    </div>
  )
}

// ----------------------------------------------------------------
// 違反 6: rerenderDependencies — 依存配列にオブジェクトリテラルを渡している
// ----------------------------------------------------------------
export function FilteredList({ userId }: { userId: string }) {
  const [items, setItems] = useState<string[]>([])

  useEffect(() => {
    fetch(`/api/items?user=${userId}`)
      .then((res) => res.json())
      .then(setItems)
  }, [{ id: userId }] as unknown as [])

  return <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
}
