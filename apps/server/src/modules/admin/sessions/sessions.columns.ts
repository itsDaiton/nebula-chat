import { sql } from 'drizzle-orm';
import { sessions } from '@nebula-chat/db';

export const adminSessionColumns = {
  id: sessions.id,
  userId: sessions.userId,
  title: sessions.title,
  model: sessions.model,
  archived: sql<boolean>`${sessions.archivedAt} is not null`,
  messageCount: sql<number>`(select count(*)::int from "messages" where "messages"."session_id" = "sessions"."id")`,
  createdAt: sessions.createdAt,
  updatedAt: sessions.updatedAt,
};
