import type { SettingsSearchResultsProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';

/** The settings that match the search box, each with the section it lives in. */
export const SettingsSearchResults = ({
  results,
  sections,
  onPick,
}: SettingsSearchResultsProps) => (
  <ul aria-label={resources.settings.search.label} className="flex flex-col gap-1">
    {results.length === 0 && (
      <li className="px-2.5 py-2 text-sm text-muted-foreground">
        {resources.settings.search.empty}
      </li>
    )}
    {results.map(({ section, label }) => (
      <li key={`${section}-${label}`}>
        <button
          type="button"
          onClick={() => onPick(section)}
          className="flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left text-sm outline-none hover:bg-hover focus-visible:ring-3 focus-visible:ring-ring/50"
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
