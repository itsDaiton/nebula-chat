import { ConflictError } from '@nebula-chat/errors';
import type { AdminChangeLogLevelDTO } from '@server/modules/admin/logLevels/logLevels.types';
import { auditService } from '@server/modules/audit/audit.service';
import { logLevelService } from '@server/modules/logLevel/logLevel.service';
import type { LogLevelServiceQuery } from '@server/modules/logLevel/logLevel.types';

// A revert re-sends the held level for a second, so each instance's own timer restores its boot level.
const REVERT_TTL_SECONDS = 1;

// Reports carry no boot-time level, so a revert needs the level some instance holds temporarily.
const heldLevel = async (service: LogLevelServiceQuery['service'], target: string) => {
  const { reports } = await logLevelService.read(service);
  const held = reports
    .flatMap(({ levels }) => levels)
    .find((state) => state.target === target && state.expiresAt !== null);
  if (!held || held.level === 'silent') {
    throw new ConflictError(`The ${service}'s ${target} level has no temporary change to revert.`);
  }
  return held.level;
};

export const adminLogLevelsService = {
  // Audited before the broadcast, so a failed Audit write changes nothing.
  async changeLogLevel(input: AdminChangeLogLevelDTO, admin: { id: string; name: string }) {
    const { service, component } = input;
    const target = component ?? 'root';
    const { level, ttlSeconds } =
      'revert' in input
        ? { level: await heldLevel(service, target), ttlSeconds: REVERT_TTL_SECONDS }
        : input;
    await auditService.append({
      actorType: 'admin',
      actorUserId: admin.id,
      action: 'log_level.changed',
      targetType: 'service',
      targetId: service,
      detail: { service, target, level, ttlSeconds },
    });
    return logLevelService.change({
      service,
      ...(component && { component }),
      level,
      ttlSeconds,
      // otel drops a blank operator, and an id is the one identifier safe to log.
      operator: admin.name.trim() || admin.id,
    });
  },
};
