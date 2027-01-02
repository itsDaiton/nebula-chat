import type { LanguageRegistration } from 'shiki/core';
import type { Effort, ModelProvider } from '@nebula-chat/contracts';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode, Ref } from 'react';

export type ThemeMode = 'light' | 'dark';

/** The reasoning effort a Model takes, lowest first. */
export type EffortScale = {
  levels: Effort[];
  /** The levels this User may use, always the first ones of `levels`. */
  openLevels: Effort[];
  /** What an unset effort becomes for this User. */
  defaultLevel: Effort;
};

export type ToggleState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
};

export type AppHeaderProps = {
  leftOpen: boolean;
  rightOpen: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onOpenSearch: () => void;
  /** A page with nothing to inspect has no right panel to toggle. */
  hideRightToggle?: boolean;
  /** Where focus comes back to once a panel closes. */
  leftToggleRef?: Ref<HTMLButtonElement>;
  rightToggleRef?: Ref<HTMLButtonElement>;
};

export type ClosedPanelActionsProps = {
  onOpenPanel: () => void;
  onOpenSearch: () => void;
  toggleRef?: Ref<HTMLButtonElement>;
};

export type LeftPanelProps = {
  open: boolean;
  children: ReactNode;
};

export type RightPanelProps = {
  open: boolean;
  floats: boolean;
  children: ReactNode;
};

export type PanelTopProps = {
  onToggle: () => void;
  toggleRef?: Ref<HTMLButtonElement>;
};

export type ShellPanelsOptions = {
  /** Beside a new chat the right panel starts closed, however it was left before. */
  isNewChat: boolean;
  hideRight: boolean;
};

export type HeaderSlotState = {
  slot: HTMLElement | null;
  setSlot: (slot: HTMLElement | null) => void;
};

export type AppShellProps = {
  children: ReactNode;
  /** The left panel's body above the account footer; the Sessions list when unset. */
  renderLeftPanel?: (onNavigate?: () => void) => ReactNode;
  /** The right panel's body; the Inspector when unset. */
  renderRightPanel?: (onClose: () => void) => ReactNode;
  hideRightPanel?: boolean;
};

/** The overlays of the small layout, with the bodies `AppShell` resolved for each side. */
export type ShellSheetsProps = Required<
  Pick<AppShellProps, 'renderLeftPanel' | 'renderRightPanel'>
> & {
  leftOpen: boolean;
  rightOpen: boolean;
};

export type ProviderLogoProps = {
  provider: ModelProvider;
  className?: string;
};

export type NebulaLogoProps = {
  /** Only the mark, where the name has no room. */
  markOnly?: boolean;
  className?: string;
};

export type IconActionProps = {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  shortcut?: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
};

export type PanelState = {
  leftOpen: boolean;
  rightOpen: boolean;
  /** The Inspector as a bottom sheet below the large breakpoint; transient. */
  sheetOpen: boolean;
  /** The Inspector beside a new chat, apart from `rightOpen` so it never changes what a Session remembers; transient. */
  newChatPanelOpen: boolean;
  toggleLeft: () => void;
  toggleRight: () => void;
  toggleNewChatPanel: () => void;
  /** Its first Message made the new chat a Session: the panel stays as it is on screen. */
  keepNewChatPanel: () => void;
  closeNewChatPanel: () => void;
  /** Opens the Inspector in whichever form the layout shows it; `sheet: false` leaves the mobile sheet down. */
  openRight: (options?: { sheet?: boolean }) => void;
  closeSheet: () => void;
  toggleSheet: () => void;
};

export type OS = 'mac' | 'windows';

/** A password field whose masking its owner controls. */
export type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
  visible: boolean;
  onToggleVisibility: () => void;
};

export type ChartDatum = { date: string; seriesKey: string; value: number };

export type ChartSeries = { key: string; label: string; paint?: string };

/** A series' name at the end of its band, `y` pixels from the chart's top. */
export type ChartEndLabel = { key: string; label: string; y: number };

type ChartFormats = {
  formatValue: (value: number) => string;
  formatDate: (date: string) => string;
};

export type AreaChartProps = ChartFormats & {
  dates: readonly string[];
  values: readonly number[];
  height: number;
  ariaLabel: string;
};

export type StackedBarChartProps = ChartFormats & {
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  hoverIndex: number | null;
  onHoverIndexChange: (index: number | null) => void;
  ariaLabel: string;
};

export type StackedAreaChartProps = StackedBarChartProps & {
  activeSeries: string | null;
  onActiveSeriesChange: (key: string) => void;
};

export type ChartKeyProps = { label: string; paint: string | undefined };

export type SparklineProps = { values: readonly number[]; label: string };

export type ShareBarProps = { share: number; active?: boolean };

export type AppearanceValues = {
  font: 'geist' | 'system';
  responseFont: 'match' | 'geist' | 'system';
  transcriptSize: 'small' | 'medium' | 'large';
  transcriptWidth: 'narrow' | 'wide';
  motion: 'system' | 'reduced' | 'full';
};

export type AppearanceState = AppearanceValues & {
  setAppearance: <Key extends keyof AppearanceValues>(
    setting: Key,
    value: AppearanceValues[Key],
  ) => void;
};

/** A Ctrl/⌘ shortcut: the key, with Shift when `shift` is set. */
export type Shortcut = {
  key: string;
  shift?: boolean;
};

export type ShortcutKeysProps = {
  shortcut: Shortcut;
};

type AlertStatus = 'error' | 'success';

export type FormAlertProps = {
  message?: string;
  status?: AlertStatus;
};

export type NoticeProps = {
  icon: LucideIcon;
  tone?: 'neutral' | 'warning' | 'destructive';
  className?: string;
  children: ReactNode;
};

export type StateMessageProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  role?: 'alert';
};

export type SegmentedControlProps<T extends string | number> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
};

export type ErrorStateProps = {
  title: string;
  error: Error;
  onRetry: () => void;
  /** True while the refetch runs. */
  isRetrying?: boolean;
};

export type PanelCloseButtonProps = { label: string; onClick: () => void };

export type SkeletonListProps = { count: number; className?: string };

export type OutcomeIconProps = {
  icon: LucideIcon;
  className?: string;
};

export type CardSkeletonProps = { label: string };

export type CardHeadingProps = {
  title: string;
  description?: ReactNode;
};

/** What a result card reports: `sent` is an email on its way, `warning` a dead link with a way to get a new one. */
type CardOutcome = AlertStatus | 'warning' | 'sent';

export type CardStatusProps = {
  title: string;
  status: CardOutcome;
  message: string;
  children?: ReactNode;
};

export type TotpInputProps = {
  value: string;
  onChange: (code: string) => void;
  onBlur?: () => void;
  id?: string;
  autoFocus?: boolean;
  'aria-invalid'?: boolean;
  'aria-errormessage'?: string;
  /** `large` is the sign-in card's, split in two groups. */
  size?: 'compact' | 'large';
};

type KeyHint = {
  keys: string[];
  label: string;
};

export type KeyHintsFooterProps = {
  hints: KeyHint[];
  trailing?: string;
};

export type PendingSpinnerProps = {
  label: string;
  className?: string;
};

export type CopiedState = {
  copiedId: string | null;
  setCopiedId: (copiedId: string | null) => void;
};

export type AllowedLanguage = {
  names: string[];
  load: () => Promise<{ default: LanguageRegistration[] }>;
  /** Code that embeds other languages, which Shiki colours only if their grammars are loaded too. */
  embeds?: RegExp;
};

export type StarTone = 'plain' | 'teal' | 'rose';

export type Star = { x: number; y: number; radius: number; tone: StarTone; opacity: number };

/** Every star of one tone and opacity, as one SVG path. */
export type StarGroup = { key: string; tone: StarTone; opacity: number; path: string };

export type StarPathsProps = { stars: StarGroup[] };

export type GalaxyProps = { className?: string };

export type HighlightedTextProps = {
  text: string;
  query: string;
};

/** A refetch held back until its window ends. */
export type RunThrottle = { timer: ReturnType<typeof setTimeout>; queued: boolean };

export type PaletteAction = {
  id: string;
  group: string;
  label: string;
  keywords?: string[];
  icon: ReactNode;
  /** Listed as the action's hint; the owner binds the same shortcut. */
  shortcut?: Shortcut;
  /** A tag at the end of the row, e.g. `Admin`. */
  perform: () => void;
  /** Hidden from the palette while false. */
  visible?: boolean;
};

export type PaletteState = {
  actions: PaletteAction[];
  /** Adds the actions and returns the function that removes them again. */
  register: (actions: PaletteAction[]) => () => void;
};
