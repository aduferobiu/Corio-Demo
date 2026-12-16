import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'

import { db } from '#/db/client'

// Hit on a schedule by Vercel Cron (see vercel.json). Supabase pauses free-tier
// projects after a week without activity, so this runs a real query against the
// database over the same connection the app uses — no extra keys, and it keeps
// working regardless of the Data API / RLS settings.
//
// Vercel automatically sends `Authorization: Bearer $CRON_SECRET` when the
// CRON_SECRET env var is set; when it is, anything else is rejected so the
// endpoint can't be hammered by outsiders.
export const Route = createFileRoute('/api/keep-alive')({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const secret = process.env.CRON_SECRET
        if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
          return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
        }

        try {
          await db.execute(sql`select count(*) from customers`)
          return Response.json({ ok: true, at: new Date().toISOString() })
        } catch (err) {
          console.error('keep-alive ping failed', err)
          return Response.json({ ok: false, error: 'Database ping failed' }, { status: 500 })
        }
      },
    },
  },
})
