import { createFileRoute } from '@tanstack/react-router'
import { CallPage } from '@/features/call/call-page'

// /c/<token>: the page a table's QR code opens on a guest's phone.
export const Route = createFileRoute('/c/$token')({
  component: function CallRoute() {
    return <CallPage token={Route.useParams().token} />
  },
})
