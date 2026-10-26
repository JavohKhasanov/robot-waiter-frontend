import { createFileRoute, redirect } from '@tanstack/react-router'

// Only the guest surface exists so far; the kitchen board joins it next.
export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({ to: '/guest' })
  },
})
