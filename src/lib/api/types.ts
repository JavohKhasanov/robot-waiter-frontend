/** User-facing text keyed by locale: { uz: "...", ru: "..." }. */
export type Text = Record<string, string>

export type Currency = {
  code: string
  /** ISO 4217 minor-unit digits; amounts are integers in minor units. */
  exponent: number
}

export type RestaurantMeta = {
  name: string
  currency: Currency
  default_locale: string
  locales: string[]
  idle_seconds: number
}

export type Category = {
  id: string
  name: Text
}

export type DishTag = 'signature' | 'spicy' | 'vegetarian' | 'new'

export type Dish = {
  id: string
  category_id: string
  name: Text
  description: Text
  price: number
  prep_minutes: number | null
  tags: string[]
  available: boolean
  image: { url: string; thumb_url: string } | null
}

export type GuestMenu = {
  restaurant: RestaurantMeta
  categories: Category[]
  dishes: Dish[]
  server_time: string
}

export type Table = {
  id: string
  number: number
  name: Text
  seats: number | null
}

export type CreateOrderRequest = {
  table_id: string
  locale: string
  note?: string
  items: { dish_id: string; quantity: number; note?: string }[]
}

export type GuestOrder = {
  id: string
  number: number
  status: string
  total: number
}
