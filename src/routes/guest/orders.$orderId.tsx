import { createFileRoute } from '@tanstack/react-router'
import { OrderStatusScreen } from '@/features/guest/order-status'

export const Route = createFileRoute('/guest/orders/$orderId')({
  component: OrderRoute,
})

function OrderRoute() {
  const { orderId } = Route.useParams()
  return <OrderStatusScreen orderId={orderId} />
}
