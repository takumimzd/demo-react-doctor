/**
 * BAD CODE: アーキテクチャのルール違反サンプル
 *
 * 違反ルール:
 *  - noGenericHandlerNames        : handleClick のような汎用ハンドラ名
 *  - noNestedComponentDefinition  : コンポーネント内でコンポーネントを定義
 *  - noRenderInRender             : JSX 内でインライン render 関数を呼ぶ
 */

import { useState } from 'react'

// ----------------------------------------------------------------
// 違反 1: noGenericHandlerNames — handleClick / handleChange など汎用名
// ----------------------------------------------------------------
export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleClick = () => {
    console.log('submit', email, password)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleClick()
  }

  return (
    <form onSubmit={handleSubmit}>
      <input value={email} onChange={handleChange} type="email" />
      <input
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        type="password"
      />
      <button type="submit">Login</button>
    </form>
  )
}

// ----------------------------------------------------------------
// 違反 2: noNestedComponentDefinition — 親の中でコンポーネントを定義している
// ----------------------------------------------------------------
type Item = { id: number; name: string; active: boolean }

export function ItemDashboard({ items }: { items: Item[] }) {
  // 毎レンダーで新しい型が生成されて state がリセットされる
  function ItemBadge({ item }: { item: Item }) {
    const [hovered, setHovered] = useState(false)
    return (
      <span
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ background: hovered ? 'yellow' : 'transparent' }}
      >
        {item.name}
      </span>
    )
  }

  const ActiveTag = ({ label }: { label: string }) => (
    <strong style={{ color: 'green' }}>{label}</strong>
  )

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <ItemBadge item={item} />
          {item.active && <ActiveTag label="Active" />}
        </li>
      ))}
    </ul>
  )
}

// ----------------------------------------------------------------
// 違反 3: noRenderInRender — JSX 内でインライン render 関数を呼ぶ
// ----------------------------------------------------------------
type Product = { id: number; title: string; price: number }

export function ProductList({ products }: { products: Product[] }) {
  const renderProductCard = (product: Product) => (
    <div key={product.id} style={{ border: '1px solid #ccc', padding: 8 }}>
      <h3>{product.title}</h3>
      <p>${product.price}</p>
    </div>
  )

  const renderHeader = () => (
    <header>
      <h1>Products</h1>
    </header>
  )

  return (
    <section>
      {renderHeader()}
      <div>{products.map(renderProductCard)}</div>
    </section>
  )
}
