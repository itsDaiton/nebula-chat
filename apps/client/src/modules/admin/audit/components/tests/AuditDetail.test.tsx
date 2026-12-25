import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import { AuditDetail } from '@/modules/admin/audit/components/AuditDetail';
import { resources } from '@/resources';
import { formatTimestampFull } from '@/shared/utils/format/date';
import { renderWithProviders } from '@/test/render';

const { detail: text } = resources.admin.audit;

/** Renders an entry with any detail, also one no action writes, hence the cast; returns its labelled fields. */
const renderDetail = (detail: Record<string, unknown>) => {
  renderWithProviders(
    <AuditDetail
      entry={
        {
          id: '0190a1b2-0000-7000-8000-000000000001',
          actorType: 'operator',
          actorUserId: null,
          actorName: null,
          action: 'user.banned',
          targetType: 'user',
          targetId: 'spam-bot-42',
          targetLabel: 'spam-bot-42@mail.test',
          createdAt: '2026-10-27T21:02:11Z',
          detail,
        } as AuditEntry
      }
    />,
  );
  const section = within(screen.getByRole('region', { name: text.detail }));
  const values = section.queryAllByRole('definition');
  return Object.fromEntries(
    section
      .queryAllByRole('term')
      .map((term, index) => [term.textContent, values[index]?.textContent]),
  );
};

describe('AuditDetail', () => {
  it('labels each flat value, with a time formatted and an id in full', () => {
    const userId = '0190a1b2-0000-7000-8000-00000000000a';

    expect(
      renderDetail({
        reason: 'Automated prompts',
        expiresAt: '2026-11-10T00:00:00.000Z',
        cancelledRuns: 1,
        notified: false,
        userId,
      }),
    ).toEqual({
      reason: 'Automated prompts',
      expiresAt: formatTimestampFull('2026-11-10T00:00:00.000Z'),
      cancelledRuns: '1',
      notified: 'false',
      userId,
    });
  });

  it('shows a nested value in full as JSON', () => {
    const role = { from: 'user', to: 'admin' };
    const scopes = ['runs', { level: 'debug' }];

    expect(renderDetail({ role, scopes })).toEqual({
      role: JSON.stringify(role, null, 2),
      scopes: JSON.stringify(scopes, null, 2),
    });
  });

  it('keeps the field of an empty value, with a dash', () => {
    expect(renderDetail({ reason: null, note: '' })).toEqual({ reason: '—', note: '—' });
  });

  it('says so when the entry has no detail', () => {
    expect(renderDetail({})).toEqual({});
    expect(screen.getByText(text.none)).toBeInTheDocument();
  });
});
