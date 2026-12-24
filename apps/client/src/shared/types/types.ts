import type { createHighlighter } from 'shiki';
import type { ModelProvider } from '@nebula-chat/contracts';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark';

export type ToggleState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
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

export type StackedAreaChartProps = {
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  /** Omit both for a chart whose series are not selectable. */
  activeSeries?: string | null;
  onActiveSeriesChange?: (key: string) => void;
  hoverIndex: number | null;
  onHoverIndexChange: (index: number | null) => void;
  ariaLabel: string;
  formatValue: (value: number) => string;
  formatDate: (date: string) => string;
};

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

export type StateMessageProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  role?: 'alert';
};

export type ErrorStateProps = {
  title: string;
  error: Error;
  onRetry: () => void;
  /** True while the refetch runs. */
  isRetrying?: boolean;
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

export type Highlighter = Awaited<ReturnType<typeof createHighlighter>>;
