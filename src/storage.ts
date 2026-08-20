import type { CartLine, InventoryItem, Listing } from './types'
import { INITIAL_LISTINGS, STARTER_GOLD } from './data'

const KEY = 'game-item-market:v1'

type Saved = {
  gold: number
  listings: Listing[]
  inventory: InventoryItem[]
  cart: CartLine[]
}

export function loadState(): Saved {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) {
      return {
        gold: STARTER_GOLD,
        listings: INITIAL_LISTINGS,
        inventory: [],
        cart: [],
      }
    }
    const parsed = JSON.parse(raw) as Saved
    return {
      gold: parsed.gold ?? STARTER_GOLD,
      listings: parsed.listings?.length ? parsed.listings : INITIAL_LISTINGS,
      inventory: parsed.inventory ?? [],
      cart: parsed.cart ?? [],
    }
  } catch {
    return {
      gold: STARTER_GOLD,
      listings: INITIAL_LISTINGS,
      inventory: [],
      cart: [],
    }
  }
}

export function saveState(state: Saved) {
  localStorage.setItem(KEY, JSON.stringify(state))
}
