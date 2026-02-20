/**
 * GOOD CODE: パフォーマンスの修正版
 *
 * 修正内容:
 *  - noInlinePropOnMemoComponent    → useCallback / モジュール定数で安定した参照
 *  - rerenderMemoWithDefaultValue   → デフォルト値をモジュールレベル定数に移動
 *  - renderingHydrationNoFlicker    → useSyncExternalStore でハイドレーション対応
 *  - noUsememoSimpleExpression      → 単純な計算は useMemo を使わない
 *  - noArrayIndexAsKey              → DataPoint 型で明示的な id を持たせる
 */

import { useState, useCallback, useMemo, memo, useSyncExternalStore } from 'react'

// ================================================================
// 修正 1: noInlinePropOnMemoComponent + noArrayIndexAsKey
// ================================================================

// データポイントに明示的なインデックスを持たせて index-key 問題を回避
type DataPoint = { pointIndex: number; value: number }

const ExpensiveChart = memo(function ExpensiveChart({
  data,
  onPointClick,
  style,
}: {
  data: DataPoint[]
  onPointClick: (index: number) => void
  style: React.CSSProperties
}) {
  return (
    <svg style={style}>
      {data.map((point) => (
        // pointIndex はオブジェクトのプロパティ → 配列インデックスの直接使用ではない
        <circle
          key={point.pointIndex}
          cx={point.pointIndex * 10}
          cy={point.value}
          r={4}
          onClick={() => onPointClick(point.pointIndex)}
        />
      ))}
    </svg>
  )
})

// チャートのスタイルはモジュールレベルの定数にする（毎レンダーで生成しない）
const CHART_STYLE: React.CSSProperties = { border: '1px solid gray' }

export function Dashboard({ data }: { data: number[] }) {
  const [selected, setSelected] = useState<number | null>(null)

  // useCallback で関数参照を安定させる → memo が有効になる
  const handlePointClick = useCallback((i: number) => {
    setSelected(i)
  }, [])

  // number[] を DataPoint[] に変換（useMemo で安定させる）
  const dataPoints = useMemo<DataPoint[]>(
    () => data.map((value, pointIndex) => ({ pointIndex, value })),
    [data]
  )

  return (
    <div>
      {/* useCallback + モジュール定数 → memo が正しく機能する */}
      <ExpensiveChart
        data={dataPoints}
        onPointClick={handlePointClick}
        style={CHART_STYLE}
      />
      <p>Selected: {selected}</p>
    </div>
  )
}

// ================================================================
// 修正 2: rerenderMemoWithDefaultValue — モジュールレベル定数に移動
// ================================================================
type Row = { id: number; label: string }
type TableOptions = { sortable?: boolean; filterable?: boolean }

// モジュールレベルの定数 → 毎レンダーで新しい参照が生成されない
const EMPTY_ROWS: Row[] = []
const EMPTY_OPTIONS: TableOptions = {}
const EMPTY_HEADERS: string[] = []

export function DataTable({
  rows = EMPTY_ROWS,
  options = EMPTY_OPTIONS,
  headers = EMPTY_HEADERS,
}: {
  rows?: Row[]
  options?: TableOptions
  headers?: string[]
}) {
  return (
    <table>
      <thead>
        <tr>
          {/* ヘッダー文字列が一意なら文字列を key にする */}
          {headers.map((h) => <th key={h}>{h}</th>)}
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

// ================================================================
// 修正 3: renderingHydrationNoFlicker — useSyncExternalStore を使う
// ================================================================

// 空のサブスクライブ関数はモジュールレベルに定義
function subscribe() {
  return () => {}
}

// クライアント判定を useSyncExternalStore で行う（フラッシュなし）
function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,   // クライアント側スナップショット
    () => false   // サーバー側スナップショット（SSR 時は false）
  )
}

export function ClientOnlyWidget() {
  const isClient = useIsClient()

  // useEffect(setState, []) と違い、ハイドレーションフラッシュが発生しない
  if (!isClient) return null

  return <div>Client-only content</div>
}

// ================================================================
// 修正 4: noUsememoSimpleExpression — 単純な式は useMemo を使わない
// ================================================================
export function PriceDisplay({ price, quantity }: { price: number; quantity: number }) {
  // 単純な計算には useMemo を使わない（オーバーヘッドの方が大きい）
  const total = price * quantity
  const label = 'Total'
  const doubled = price * 2

  // 本当にコストの高い計算にだけ useMemo を使う
  const expensiveStat = useMemo(() => {
    return Array.from({ length: 10000 }, (_, i) => i * price).reduce((a, b) => a + b, 0)
  }, [price])

  return (
    <p>
      {label}: {total} (doubled: {doubled}, stat: {expensiveStat})
    </p>
  )
}
