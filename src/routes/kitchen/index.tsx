import { createFileRoute } from '@tanstack/react-router'
import { KitchenScreen } from '@/features/kitchen/kitchen-screen'

export const Route = createFileRoute('/kitchen/')({
  component: KitchenScreen,
})
