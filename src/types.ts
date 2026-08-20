export type CategoryId =
  | 'weapon'
  | 'armor'
  | 'skin'
  | 'consumable'
  | 'mount'
  | 'special'

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export type Listing = {
  id: string
  name: string
  description: string
  category: CategoryId
  rarity: Rarity
  price: number
  seller: string
  stock: number
  listedAt: string
  glyph: string
}

export type InventoryItem = {
  listingId: string
  name: string
  category: CategoryId
  rarity: Rarity
  glyph: string
  qty: number
}

export type CartLine = {
  listingId: string
  qty: number
}
