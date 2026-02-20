/**
 * GOOD CODE: アーキテクチャの修正版
 *
 * 修正内容:
 *  - noGenericHandlerNames        → 「何をするか」を表す具体的な名前に変更
 *  - noNestedComponentDefinition  → ItemBadge / ActiveTag をモジュールトップレベルに移動
 *  - noRenderInRender             → renderHeader / renderProductCard を独立コンポーネントに抽出
 */

import { useState } from 'react'

// ----------------------------------------------------------------
// 修正 1: noGenericHandlerNames — 具体的な名前に変更
// ----------------------------------------------------------------
export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // handleClick → submitLoginCredentials
  function submitLoginCredentials() {
    console.log('submit', email, password)
  }

  // handleChange → updateEmail
  function updateEmail(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value)
  }

  return (
    // preventDefault は React 19 の form action で不要に
    <form action={submitLoginCredentials}>
      <input value={email} onChange={updateEmail} type="email" />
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
// 修正 2: noNestedComponentDefinition — モジュールトップレベルに移動
// ----------------------------------------------------------------
type Item = { id: number; name: string; active: boolean }

// ItemBadge を親の外に定義 → state が毎レンダーでリセットされない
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

// ActiveTag もモジュールトップレベルに定義
function ActiveTag({ label }: { label: string }) {
  return <strong style={{ color: 'green' }}>{label}</strong>
}

export function ItemDashboard({ items }: { items: Item[] }) {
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
// 修正 3: noRenderInRender — 独立したコンポーネントに抽出
// ----------------------------------------------------------------
type Product = { id: number; title: string; price: number }

// renderProductCard → 独立コンポーネント ProductCard
function ProductCard({ product }: { product: Product }) {
  return (
    <div style={{ border: '1px solid #ccc', padding: 8 }}>
      <h3>{product.title}</h3>
      <p>${product.price}</p>
    </div>
  )
}

// renderHeader → 独立コンポーネント ProductHeader
function ProductHeader() {
  return (
    <header>
      <h1>Products</h1>
    </header>
  )
}

export function ProductList({ products }: { products: Product[] }) {
  return (
    <section>
      <ProductHeader />
      <div>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
