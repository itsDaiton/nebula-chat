import { useUsageHoverStore } from '@/modules/admin/usage/stores/useUsageHoverStore';

/** The hovered day of a series, else its latest: the chart, ranked list and right panel all read the same one. */
export const useHoveredDay = (days: string[] | undefined) => {
  const hovered = useUsageHoverStore((state) => state.day);
  const setDay = useUsageHoverStore((state) => state.setDay);

  const found = days && hovered ? days.indexOf(hovered) : -1;
  const hoverIndex = found === -1 ? null : found;
  const dayIndex = hoverIndex ?? (days?.length ?? 1) - 1;

  return {
    hoverIndex,
    dayIndex,
    day: days?.[dayIndex] ?? null,
    setHoverIndex: (index: number | null) =>
      setDay(index === null ? null : (days?.[index] ?? null)),
  };
};
