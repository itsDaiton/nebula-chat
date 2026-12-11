import type { ModelProvider } from '@nebula-chat/contracts';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

export type MarkdownContentProps = {
  content: string;
};

export type ThemeMode = 'light' | 'dark';

export type UseThemeModeReturn = {
  themeMode: ThemeMode;
  setThemeMode: (themeMode: ThemeMode) => void;
  toggleThemeMode: () => void;
};

export type SearchState = {
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  toggleSearch: () => void;
};

export type DrawerState = {
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
};

export type AppHeaderProps = {
  isDesktop: boolean;
  leftOpen: boolean;
  rightOpen: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onOpenSearch: () => void;
  /** A page with nothing to inspect has no right panel to toggle. */
  hideRightToggle?: boolean;
};

export type AppShellProps = {
  children: ReactNode;
  /** The left panel's body above the account footer; the Sessions list when unset. */
  renderLeftPanel?: (onNavigate?: () => void) => ReactNode;
  /** The right panel's body; the Inspector when unset. */
  renderRightPanel?: (onClose: () => void) => ReactNode;
  hideRightPanel?: boolean;
};

export type ProviderLogoProps = {
  provider: ModelProvider;
  className?: string;
};

export type NebulaLogoProps = {
  className?: string;
};

export type IconActionProps = {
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
  toggleLeft: () => void;
  toggleRight: () => void;
  /** Opens the Inspector in whichever form the layout shows it. */
  openRight: () => void;
  /** Opens the Inspector's desktop panel only, leaving the mobile sheet down. */
  openRightPanel: () => void;
  closeSheet: () => void;
  toggleSheet: () => void;
};

export type OS = 'mac' | 'windows';

/** A password field whose masking its owner controls. */
export type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
  visible: boolean;
  onToggleVisibility: () => void;
};

export type ScrollPositionState = {
  isAtBottom: boolean;
  markAtBottom: (isAtBottom: boolean) => void;
};

export type ChartDatum = { date: string; seriesKey: string; value: number };

export type ChartSeries = { key: string; label: string; paint?: string };

type ChartTooltipRow = { key: string; label: string; value: number; active: boolean };

type ChartTooltipContext = { index: number; date: string; rows: ChartTooltipRow[] };

export type StackedAreaChartProps = {
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  /** Omit both for a chart whose series are not selectable. */
  activeSeries?: string | null;
  onActiveSeriesChange?: (key: string | null) => void;
  hoverIndex: number | null;
  onHoverIndexChange: (index: number | null) => void;
  height?: number;
  ariaLabel: string;
  formatValue?: (value: number) => string;
  formatDate?: (date: string) => string;
  renderTooltip?: (context: ChartTooltipContext) => ReactNode;
};

type TrendSeries = { key: string; label: string; values: readonly number[] };

export type TrendChartProps = {
  days: readonly string[];
  series: readonly [TrendSeries] | readonly [TrendSeries, TrendSeries];
  height?: number;
  ariaLabel: string;
  formatValue?: (value: number) => string;
  formatDate?: (date: string) => string;
};

export type SparklineProps = { values: readonly number[]; label: string };

export type ShareBarProps = { share: number; active?: boolean };

type AppearanceFont = 'geist' | 'system';
type ResponseFont = 'match' | 'geist' | 'system';
type TranscriptSize = 'small' | 'medium' | 'large';
type TranscriptWidth = 'narrow' | 'wide';
type MotionPreference = 'system' | 'reduced' | 'full';

type AppearanceValues = {
  font: AppearanceFont;
  responseFont: ResponseFont;
  transcriptSize: TranscriptSize;
  transcriptWidth: TranscriptWidth;
  motion: MotionPreference;
};

export type AppearanceState = AppearanceValues & {
  setAppearance: (values: Partial<AppearanceValues>) => void;
};

export type UseKeyboardHandlerProps = {
  message: string;
  isLoading: boolean;
  handleMessageSend: () => void;
};

/** A Ctrl/⌘ shortcut: the key, with Shift when `shift` is set. */
export type Shortcut = {
  key: string;
  shift?: boolean;
};

export type ShortcutKeysProps = {
  shortcut: Shortcut;
  /** Classes for each key cap. */
  kbdClassName?: string;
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

export type SkeletonListProps = { count: number; className?: string };

export type CardSkeletonProps = { label: string };

export type CardHeadingProps = {
  title: string;
  description?: ReactNode;
};

export type CardStatusProps = {
  title: string;
  status: AlertStatus;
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
