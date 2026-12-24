import type { SettingsSearchResultsProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';

export const SettingsSearchResults = ({
  results,
  sections,
  onPick,
}: SettingsSearchResultsProps) => (
  <ul
    aria-label={resources.settings.search.label}
    className="-m-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto p-1"
  >
    {results.length === 0 && (
      <li className="px-2 py-2 text-sm text-muted-foreground">{resources.settings.search.empty}</li>
    )}
    {results.map(({ section, label }) => (
      <li key={`${section}-${label}`}>
        <button
          type="button"
          onClick={() => onPick(section)}
          className="flex max-md:min-h-11 w-full flex-col rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover"
        >
          {label}
          <span className="text-xs text-muted-foreground">
            {sections.find((entry) => entry.id === section)?.label}
          </span>
        </button>
      </li>
    ))}
  </ul>
);
