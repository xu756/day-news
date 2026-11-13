import { createFileRoute, redirect } from '@tanstack/react-router'
import { getDigestDays } from '#/lib/digest'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    const days = getDigestDays()
    const latest = days[0] as (typeof days)[number] | undefined
    if (latest) {
      throw redirect({
        to: '/digest/$slug',
        params: { slug: latest.day },
      })
    }
    throw redirect({ to: '/digest' })
  },
  component: () => null,
})
