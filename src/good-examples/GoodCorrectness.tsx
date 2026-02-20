/**
 * GOOD CODE: 正確性の修正版
 *
 * 修正内容:
 *  - noArrayIndexAsKey        → ユニーク ID を key として使用
 *  - renderingConditionalRender → .length > 0 && <JSX> で 0 の表示を防ぐ
 *  - noPreventDefault         → React 19 の form action で preventDefault() を排除
 */

type Task = { id: number; title: string; done: boolean }
type Tag = { id: string; label: string }
type Notification = { id: string; message: string }

// ----------------------------------------------------------------
// 修正 1: noArrayIndexAsKey — ユニーク ID を key に使う
// ----------------------------------------------------------------
export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul>
      {tasks.map((task) => (
        // index の代わりに task.id（安定した一意 ID）を使う
        <li key={task.id}>
          {task.title} — {task.done ? '✓' : '…'}
        </li>
      ))}
    </ul>
  )
}

// タグは文字列そのものが一意な場合は文字列を key にする
export function TagCloud({ tags }: { tags: Tag[] }) {
  return (
    <div>
      {tags.map((tag) => (
        <span key={tag.id} style={{ margin: 4 }}>
          #{tag.label}
        </span>
      ))}
    </div>
  )
}

// ----------------------------------------------------------------
// 修正 2: renderingConditionalRender — .length > 0 で 0 の表示を防ぐ
// ----------------------------------------------------------------
export function NotificationBell({
  notifications,
}: {
  notifications: Notification[]
}) {
  return (
    <div>
      {/* length > 0 で確実にブール値になる */}
      {notifications.length > 0 && (
        <ul>
          {notifications.map((n) => (
            // index ではなく n.id を key に使う
            <li key={n.id}>{n.message}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ----------------------------------------------------------------
// 修正 3: noPreventDefault — React 19 の form action を使う
// ----------------------------------------------------------------
export function SearchForm({
  onSearch,
}: {
  onSearch: (query: string) => void
}) {
  // React 19: action 属性に関数を渡すと FormData が引数で受け取れる
  // preventDefault() が不要で、JavaScript なしでも動作する
  function performSearch(formData: FormData) {
    onSearch(formData.get('query') as string)
  }

  return (
    <form action={performSearch}>
      <input name="query" type="search" placeholder="Search…" />
      <button type="submit">Search</button>
    </form>
  )
}
