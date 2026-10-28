/** User-facing text keyed by locale: { uz: "...", ru: "..." }. */
export type Text = Record<string, string>

export type Image = { url: string; thumb_url: string }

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
  image: Image | null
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
  /** What the table waits for (hall view); see lib/hall. */
  status?: HallStatus
}

export type HallStatus = 'free' | 'ordered' | 'ready' | 'called' | 'delivering' | 'served' | 'problem'

export type HallTable = Table & {
  status: HallStatus
  /** When it took this status; null while free. */
  since: string | null
  orders: { id: string; number: number; status: OrderStatus }[]
  /** The robot on its way or standing there. */
  robot?: string
  /** The robot call open for the table. */
  call: { id: string; status: CallStatus } | null
}

export type CallStatus = 'waiting' | 'sent' | 'arrived' | 'done' | 'cancelled' | 'failed'

/** A robot called to a table, from its QR code or by staff. */
export type RobotCall = {
  id: string
  status: CallStatus
  source: 'qr' | 'staff'
  table: { id: string; number: number; name: Text }
  robot_id: string | null
  robot?: string
  failure?: string
  created_at: string
  sent_at: string | null
  arrived_at: string | null
  leave_at: string | null
}

export type CreateOrderRequest = {
  table_id: string
  locale: string
  note?: string
  items: { dish_id: string; quantity: number; note?: string }[]
}

export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'ready'
  | 'loaded'
  | 'delivering'
  | 'at_table'
  | 'delivered'
  | 'not_received'
  | 'closed'
  | 'cancelled'

export type OrderItem = {
  id: string
  dish_id: string
  name: Text
  unit_price: number
  quantity: number
  note?: string
  ready_at: string | null
}

/** Same shape in REST responses and realtime messages. */
export type Order = {
  id: string
  number: number
  status: OrderStatus
  /** Increases with every change; a lower version is stale. */
  version: number
  table: { id: string; number: number; name: Text }
  currency: string
  total: number
  guest_locale: string
  note?: string
  cancel_reason?: string
  created_at: string
  updated_at: string
  closed_at?: string
  items: OrderItem[]
}

export type KitchenBoard = {
  orders: Order[]
  thresholds: { warn_minutes: number; late_minutes: number }
  /** chime on new orders (admin setting) */
  sound: boolean
  server_time: string
}

export type Robot = {
  id: string
  name: string
  trays: number
  online: boolean
  /** null when the robot did not report it */
  battery_pct: number | null
  charging: boolean
  detail?: string
  /** a development robot that only exists in the server's memory */
  simulated: boolean
  /** reasons it must not be sent anywhere; empty when it can drive */
  faults: RobotFault[]
  /** kitchen and home points are set, so the robot can take trips */
  ready: boolean
  checked_at: string
}

export type RobotFaultCode = 'emergency_stop' | 'manual_control' | 'drive_error' | 'position_lost' | 'state_unknown'

export type RobotFault = {
  code: RobotFaultCode
  /** the robot's own words, for whoever fixes it */
  detail?: string
}

export type TripStatus = 'loading' | 'delivering' | 'returning' | 'completed' | 'cancelled' | 'failed'
export type StopStatus = 'pending' | 'starting' | 'moving' | 'arrived' | 'done' | 'failed'

export type TripStop = {
  id: string
  position: number
  table: { id: string; number: number; name: Text }
  status: StopStatus
  arrived_at: string | null
  done_at: string | null
}

export type TripSlot = {
  tray: number
  order_id: string
  order_number: number
  order_status: OrderStatus
  stop_id: string
}

/** The kitchen's view of a delivery run. Same shape in REST and realtime. */
export type Trip = {
  id: string
  robot_id: string
  robot_name: string
  status: TripStatus
  version: number
  current_stop: number | null
  failure?: string
  loaded_at: string | null
  dispatched_at: string | null
  finished_at: string | null
  created_at: string
  stops: TripStop[]
  slots: TripSlot[]
}

/** What the robot's own screen may show: other tables' orders stay hidden. */
export type RobotTrip = {
  id: string
  status: TripStatus
  version: number
  stop: { id: string; position: number; table: { id: string; number: number; name: Text }; status: StopStatus; arrived_at: string | null } | null
  stops: number
  trays: { tray: number; occupied: boolean; here: boolean; order_number?: number }[]
}

export type GuestRobot = {
  robot: { id: string; name: string; trays: number } | null
  trip: RobotTrip | null
  handover_seconds: number
  /** The table the robot was called to: the screen serves it. */
  call: RobotCall | null
}

export type TrayCheck = { correct: boolean; tray: number; order_number?: number; table_number: number }
