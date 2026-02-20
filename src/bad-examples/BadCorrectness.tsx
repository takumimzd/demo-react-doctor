/**
 * BAD CODE: 正確性のルール違反サンプル
 *
 * 違反ルール:
 *  - noArrayIndexAsKey        : 配列インデックスを key に使っている
 *  - renderingConditionalRender : .length && <JSX> で 0 が表示されるバグ
 *  - noPreventDefault         : form で preventDefault() を使っている
 */

type Task = { id: number; title: string; done: boolean }
type Notification = { message: string }

// ----------------------------------------------------------------
// 違反 1: noArrayIndexAsKey — index を key に使っている
// ----------------------------------------------------------------
export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul>
      {tasks.map((task, index) => (
        <li key={index}>
          {task.title} — {task.done ? '✓' : '…'}
        </li>
      ))}
    </ul>
  )
}

export function TagCloud({ tags }: { tags: string[] }) {
  return (
    <div>
      {tags.map((tag, i) => (
        <span key={`tag-${i}`} style={{ margin: 4 }}>
          #{tag}
        </span>
      ))}
    </div>
  )
}

// ----------------------------------------------------------------
// 違反 2: renderingConditionalRender — .length && <JSX> で 0 が表示される
// ----------------------------------------------------------------
export function NotificationBell({
  notifications,
}: {
  notifications: Notification[]
}) {
  return (
    <div>
      {/* notifications が空配列のとき "0" が画面に表示される */}
      {notifications.length && (
        <ul>
          {notifications.map((n, i) => (
            <li key={i}>{n.message}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ----------------------------------------------------------------
// 違反 3: noPreventDefault — フォームで preventDefault() を使っている
// ----------------------------------------------------------------
export function SearchForm({
  onSearch,
}: {
  onSearch: (query: string) => void
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        onSearch(fd.get('query') as string)
      }}
    >
      <input name="query" type="search" placeholder="Search…" />
      <button type="submit">Search</button>
    </form>
  )
}
