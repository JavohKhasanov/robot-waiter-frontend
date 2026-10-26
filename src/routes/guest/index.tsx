import { createFileRoute } from '@tanstack/react-router'
import { GuestMenuScreen } from '@/features/guest/guest-screen'

export const Route = createFileRoute('/guest/')({
  component: GuestMenuScreen,
})
