/**
 * BAD CODE: パフォーマンスのルール違反サンプル
 *
 * 違反ルール:
 *  - noInlinePropOnMemoComponent    : memo() コンポーネントにインライン関数・オブジェクトを渡す
 *  - rerenderMemoWithDefaultValue   : デフォルト値に {} や [] を直接書く
 *  - renderingHydrationNoFlicker    : useEffect(setState, []) でマウント時に state を変更
 *  - noUsememoSimpleExpression      : 単純な式に useMemo を使う
 */

import { useState, useEffect, useMemo, memo } from 'react'

// ----------------------------------------------------------------
// 違反 1: noInlinePropOnMemoComponent — memo コンポーネントにインライン props を渡す
// ----------------------------------------------------------------
const ExpensiveChart = memo(function ExpensiveChart({
  data,
  onPointClick,
  style,
}: {
  data: number[]
  onPointClick: (index: number) => void
  style: React.CSSProperties
}) {
  return (
    <svg style={style}>
      {data.map((v, i) => (
        <circle key={i} cx={i * 10} cy={v} r={4} onClick={() => onPointClick(i)} />
      ))}
    </svg>
  )
})

export function Dashboard({ data }: { data: number[] }) {
  const [selected, setSelected] = useState<number | null>(null)

  return (
    <div>
      {/* 毎レンダーで新しい関数・オブジェクトが生成されて memo が無効化される */}
      <ExpensiveChart
        data={data}
        onPointClick={(i) => setSelected(i)}
        style={{ border: '1px solid gray' }}
      />
      <p>Selected: {selected}</p>
    </div>
  )
}

// ----------------------------------------------------------------
// 違反 2: rerenderMemoWithDefaultValue — デフォルト値に {} や [] を使っている
// ----------------------------------------------------------------
export function DataTable({
  rows = [],
  options = {},
  headers = [],
}: {
  rows?: { id: number; label: string }[]
  options?: { sortable?: boolean; filterable?: boolean }
  headers?: string[]
}) {
  return (
    <table>
      <thead>
        <tr>
          {headers.map((h, i) => <th key={i}>{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>{row.label}</td>
          </tr>
        ))}
      </tbody>
      <caption>{options.sortable ? 'Sortable' : ''}</caption>
    </table>
  )
}

// ----------------------------------------------------------------
// 違反 3: renderingHydrationNoFlicker — useEffect(setState, []) でフラッシュ
// ----------------------------------------------------------------
export function ClientOnlyWidget() {
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) return null

  return <div>Client-only content</div>
}

// ----------------------------------------------------------------
// 違反 4: noUsememoSimpleExpression — 単純な式に useMemo を使う
// ----------------------------------------------------------------
export function PriceDisplay({ price, quantity }: { price: number; quantity: number }) {
  const total = useMemo(() => price * quantity, [price, quantity])
  const label = useMemo(() => 'Total', [])
  const doubled = useMemo(() => price * 2, [price])

  return (
    <p>
      {label}: {total} (doubled: {doubled})
    </p>
  )
}
