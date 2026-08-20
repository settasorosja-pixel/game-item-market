import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import type { CartLine, CategoryId, InventoryItem, Listing, Rarity } from './types'
import { CATEGORIES, RARITY_LABEL } from './data'
import { loadState, saveState } from './storage'

const RARITY_COLOR: Record<Rarity, string> = {
  common: '#b7b3a8',
  uncommon: '#6fbf7a',
  rare: '#5aa7ff',
  epic: '#c084fc',
  legendary: '#e8c978',
}

function formatGold(n: number) {
  return new Intl.NumberFormat('th-TH').format(n)
}

export default function App() {
  const initial = loadState()
  const [gold, setGold] = useState(initial.gold)
  const [listings, setListings] = useState<Listing[]>(initial.listings)
  const [inventory, setInventory] = useState<InventoryItem[]>(initial.inventory)
  const [cart, setCart] = useState<CartLine[]>(initial.cart)
  const [category, setCategory] = useState<CategoryId | 'all'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'new' | 'price-asc' | 'price-desc'>('new')
  const [selected, setSelected] = useState<Listing | null>(null)
  const [sellOpen, setSellOpen] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    saveState({ gold, listings, inventory, cart })
  }, [gold, listings, inventory, cart])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = listings.filter((item) => {
      const catOk = category === 'all' || item.category === category
      const textOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      return catOk && textOk && item.stock > 0
    })
    rows.sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price
      if (sort === 'price-desc') return b.price - a.price
      return b.listedAt.localeCompare(a.listedAt)
    })
    return rows
  }, [listings, category, query, sort])

  const cartTotal = cart.reduce((sum, line) => {
    const item = listings.find((l) => l.id === line.listingId)
    return sum + (item ? item.price * line.qty : 0)
  }, 0)

  function flash(msg: string) {
    setToast(msg)
  }

  function addToCart(item: Listing, qty = 1) {
    if (item.stock < 1) return
    setCart((prev) => {
      const found = prev.find((l) => l.listingId === item.id)
      const nextQty = (found?.qty ?? 0) + qty
      if (nextQty > item.stock) {
        flash('สต็อกไม่พอสำหรับจำนวนนี้')
        return prev
      }
      if (found) {
        return prev.map((l) => (l.listingId === item.id ? { ...l, qty: nextQty } : l))
      }
      return [...prev, { listingId: item.id, qty }]
    })
    flash(`ใส่ ${item.name} ในตะกร้าแล้ว`)
  }

  function checkout() {
    if (!cart.length) return
    if (cartTotal > gold) {
      flash('เหรียญทองไม่พอ')
      return
    }
    for (const line of cart) {
      const item = listings.find((l) => l.id === line.listingId)
      if (!item || item.stock < line.qty) {
        flash('บางรายการสต็อกไม่พอแล้ว')
        return
      }
    }
    setGold((g) => g - cartTotal)
    setListings((prev) =>
      prev.map((item) => {
        const line = cart.find((l) => l.listingId === item.id)
        return line ? { ...item, stock: item.stock - line.qty } : item
      }),
    )
    setInventory((prev) => {
      const next = [...prev]
      for (const line of cart) {
        const item = listings.find((l) => l.id === line.listingId)
        if (!item) continue
        const idx = next.findIndex((i) => i.listingId === item.id)
        if (idx >= 0) next[idx] = { ...next[idx], qty: next[idx].qty + line.qty }
        else {
          next.push({
            listingId: item.id,
            name: item.name,
            category: item.category,
            rarity: item.rarity,
            glyph: item.glyph,
            qty: line.qty,
          })
        }
      }
      return next
    })
    setCart([])
    setCartOpen(false)
    flash('ซื้อสำเร็จ ไอเท็มเข้ากระเป๋าแล้ว')
  }

  function buyNow(item: Listing) {
    if (item.price > gold) {
      flash('เหรียญทองไม่พอ')
      return
    }
    if (item.stock < 1) return
    setGold((g) => g - item.price)
    setListings((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, stock: row.stock - 1 } : row)),
    )
    setInventory((prev) => {
      const idx = prev.findIndex((i) => i.listingId === item.id)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 }
        return copy
      }
      return [
        ...prev,
        {
          listingId: item.id,
          name: item.name,
          category: item.category,
          rarity: item.rarity,
          glyph: item.glyph,
          qty: 1,
        },
      ]
    })
    setSelected(null)
    flash(`ซื้อ ${item.name} สำเร็จ`)
  }

  function listItem(payload: Omit<Listing, 'id' | 'listedAt' | 'seller'> & { seller?: string }) {
    const listing: Listing = {
      ...payload,
      seller: payload.seller?.trim() || 'คุณ',
      id: `u-${Date.now()}`,
      listedAt: new Date().toISOString().slice(0, 10),
    }
    setListings((prev) => [listing, ...prev])
    setSellOpen(false)
    setCategory(listing.category)
    flash('ลงขายไอเท็มแล้ว')
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">✦</div>
          <div>
            <h1>AETHER BAZAAR</h1>
            <p>ตลาดซื้อขายไอเท็มในเกม</p>
          </div>
        </div>
        <div className="search">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อหรือคำอธิบายไอเท็ม"
          />
        </div>
        <div className="wallet" title="เหรียญทองในกระเป๋า">
          <span>⬤</span>
          {formatGold(gold)} G
        </div>
        <div className="actions">
          <button className="btn ghost" onClick={() => setBagOpen(true)}>
            กระเป๋า ({inventory.reduce((n, i) => n + i.qty, 0)})
          </button>
          <button className="btn ghost" onClick={() => setCartOpen(true)}>
            ตะกร้า ({cart.reduce((n, l) => n + l.qty, 0)})
          </button>
          <button className="btn gold" onClick={() => setSellOpen(true)}>
            ลงขาย
          </button>
        </div>
      </header>

      <section className="hero">
        <h2>เลือกประเภท แล้วต่อรองในตลาด</h2>
        <p>
          ไอเท็มถูกจัดหมวดชัดเจน ทั้งอาวุธ เกราะ สกิน ของใช้ สัตว์ขี่ และของพิเศษ
          ซื้อด้วยเหรียญทอง หรือลงขายของของคุณเองได้ทันที
        </p>
      </section>

      <nav className="cats" aria-label="ประเภทไอเท็ม">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={`cat${category === cat.id ? ' active' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            <strong>{cat.label}</strong>
            <span>{cat.hint}</span>
          </button>
        ))}
      </nav>

      <div className="toolbar">
        <span>{visible.length} รายการในหมวดนี้</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="new">ใหม่ล่าสุด</option>
          <option value="price-asc">ราคาต่ำ → สูง</option>
          <option value="price-desc">ราคาสูง → ต่ำ</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="empty">ยังไม่มีไอเท็มในหมวดนี้ ลองลงขายชิ้นแรกดู</div>
      ) : (
        <div className="grid">
          {visible.map((item) => (
            <article
              key={item.id}
              className="card"
              style={{ '--rarity': RARITY_COLOR[item.rarity] } as CSSProperties}
            >
              <div className="glyph">{item.glyph}</div>
              <div className="meta">
                <span>{CATEGORIES.find((c) => c.id === item.category)?.label}</span>
                <span className="badge">{RARITY_LABEL[item.rarity]}</span>
              </div>
              <h3>{item.name}</h3>
              <p className="desc">{item.description}</p>
              <div className="price-row">
                <span className="price">{formatGold(item.price)} G</span>
                <span>เหลือ {item.stock}</span>
              </div>
              <div className="actions">
                <button className="btn ghost" onClick={() => setSelected(item)}>
                  ดูรายละเอียด
                </button>
                <button className="btn gold" onClick={() => addToCart(item)}>
                  ใส่ตะกร้า
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>
                  {selected.glyph} {selected.name}
                </h3>
                <p>
                  {CATEGORIES.find((c) => c.id === selected.category)?.label} ·{' '}
                  {RARITY_LABEL[selected.rarity]} · ผู้ขาย {selected.seller}
                </p>
              </div>
              <button className="btn ghost" onClick={() => setSelected(null)}>
                ปิด
              </button>
            </div>
            <p>{selected.description}</p>
            <p className="price">{formatGold(selected.price)} G</p>
            <div className="actions">
              <button className="btn ghost" onClick={() => addToCart(selected)}>
                ใส่ตะกร้า
              </button>
              <button className="btn gold" onClick={() => buyNow(selected)}>
                ซื้อทันที
              </button>
            </div>
          </div>
        </div>
      )}

      {sellOpen && <SellForm onClose={() => setSellOpen(false)} onSubmit={listItem} />}

      {cartOpen && (
        <aside className="drawer">
          <div className="modal-head">
            <h3>ตะกร้า</h3>
            <button className="btn ghost" onClick={() => setCartOpen(false)}>
              ปิด
            </button>
          </div>
          {cart.length === 0 ? (
            <p>ยังไม่มีของในตะกร้า</p>
          ) : (
            cart.map((line) => {
              const item = listings.find((l) => l.id === line.listingId)
              if (!item) return null
              return (
                <div className="line" key={line.listingId}>
                  <div>
                    {item.glyph} {item.name}
                    <div>x{line.qty}</div>
                  </div>
                  <div>
                    <div>{formatGold(item.price * line.qty)} G</div>
                    <button
                      className="btn ghost"
                      onClick={() =>
                        setCart((prev) => prev.filter((l) => l.listingId !== line.listingId))
                      }
                    >
                      ลบ
                    </button>
                  </div>
                </div>
              )
            })
          )}
          <p className="price">รวม {formatGold(cartTotal)} G</p>
          <button className="btn gold" disabled={!cart.length} onClick={checkout}>
            ชำระด้วยเหรียญทอง
          </button>
        </aside>
      )}

      {bagOpen && (
        <aside className="drawer">
          <div className="modal-head">
            <h3>กระเป๋าไอเท็ม</h3>
            <button className="btn ghost" onClick={() => setBagOpen(false)}>
              ปิด
            </button>
          </div>
          {inventory.length === 0 ? (
            <p>ยังไม่มีของที่ซื้อไว้</p>
          ) : (
            inventory.map((item) => (
              <div className="line" key={item.listingId}>
                <div>
                  {item.glyph} {item.name}
                  <div>
                    {CATEGORIES.find((c) => c.id === item.category)?.label} ·{' '}
                    {RARITY_LABEL[item.rarity]}
                  </div>
                </div>
                <strong>x{item.qty}</strong>
              </div>
            ))
          )}
        </aside>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function SellForm({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (payload: Omit<Listing, 'id' | 'listedAt' | 'seller'> & { seller?: string }) => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<CategoryId>('weapon')
  const [rarity, setRarity] = useState<Rarity>('rare')
  const [price, setPrice] = useState(500)
  const [stock, setStock] = useState(1)
  const [glyph, setGlyph] = useState('⚔️')
  const [error, setError] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !description.trim()) {
      setError('กรอกชื่อและคำอธิบายให้ครบ')
      return
    }
    if (price < 1 || stock < 1) {
      setError('ราคาและจำนวนต้องมากกว่า 0')
      return
    }
    onSubmit({ name: name.trim(), description: description.trim(), category, rarity, price, stock, glyph })
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal wide" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-head">
          <div>
            <h3>ลงขายไอเท็ม</h3>
            <p>เลือกประเภทให้ตรงกับของที่จะขาย เพื่อให้คนหาเจอง่าย</p>
          </div>
          <button type="button" className="btn ghost" onClick={onClose}>
            ปิด
          </button>
        </div>
        <div className="form-grid">
          <label className="field">
            ชื่อไอเท็ม
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            สัญลักษณ์
            <input value={glyph} onChange={(e) => setGlyph(e.target.value)} />
          </label>
          <label className="field">
            ประเภท
            <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
              {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            ความหายาก
            <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)}>
              {(Object.keys(RARITY_LABEL) as Rarity[]).map((r) => (
                <option key={r} value={r}>
                  {RARITY_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            ราคา (G)
            <input type="number" min={1} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
          </label>
          <label className="field">
            จำนวน
            <input type="number" min={1} value={stock} onChange={(e) => setStock(Number(e.target.value))} />
          </label>
          <label className="field full">
            คำอธิบาย
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
        </div>
        {error && <p className="err">{error}</p>}
        <div className="actions" style={{ marginTop: 14 }}>
          <button type="submit" className="btn gold">
            ยืนยันลงขาย
          </button>
        </div>
      </form>
    </div>
  )
}
