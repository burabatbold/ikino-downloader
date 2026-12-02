import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowsClockwise,
  ArrowSquareOut,
  ArrowUp,
  Bank,
  Bell,
  BookmarkSimple,
  CaretDown,
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  ClockCounterClockwise,
  Copy,
  CornersIn,
  CornersOut,
  DeviceMobile,
  FilmSlate,
  FilmStrip,
  Gauge,
  Heart,
  House,
  Info,
  Lightning,
  ListNumbers,
  Lock,
  LockOpen,
  MagnifyingGlass,
  MagnifyingGlassMinus,
  Monitor,
  Pause,
  PencilSimple,
  Play,
  Plus,
  QrCode,
  SealCheck,
  ShareFat,
  ShieldCheck,
  ShieldWarning,
  SignOut,
  SkipForward,
  Sparkle,
  SpeakerHigh,
  SpeakerX,
  Subtitles,
  SubtitlesSlash,
  User,
  UserCircle,
  Warning,
  WarningCircle,
  WifiSlash,
  X,
  type Icon as PhosphorIcon,
  type IconWeight,
} from "@phosphor-icons/react";
import { cn } from "@/shared/lib/cn";

/**
 * Every icon the app draws, by role. Thin rounded outlines for navigation and chrome, solid fills for play and
 * actions, as the reference mixes them. Screens import this registry, never Phosphor directly.
 */
const registry = {
  search: [MagnifyingGlass, "regular"],
  searchEmpty: [MagnifyingGlassMinus, "regular"],
  history: [ClockCounterClockwise, "regular"],
  avatar: [UserCircle, "regular"],
  bell: [Bell, "regular"],
  play: [Play, "fill"],
  pause: [Pause, "fill"],
  next: [SkipForward, "fill"],
  volume: [SpeakerHigh, "fill"],
  muted: [SpeakerX, "fill"],
  fullscreen: [CornersOut, "regular"],
  exitFullscreen: [CornersIn, "regular"],
  back: [ArrowLeft, "regular"],
  caretDown: [CaretDown, "bold"],
  caretLeft: [CaretLeft, "bold"],
  caretRight: [CaretRight, "bold"],
  close: [X, "regular"],
  check: [Check, "bold"],
  plus: [Plus, "bold"],
  bookmark: [BookmarkSimple, "fill"],
  share: [ShareFat, "fill"],
  heart: [Heart, "fill"],
  lock: [Lock, "fill"],
  unlock: [LockOpen, "regular"],
  home: [House, "regular"],
  clips: [FilmSlate, "regular"],
  latest: [Lightning, "regular"],
  saved: [BookmarkSimple, "regular"],
  me: [User, "regular"],
  offline: [WifiSlash, "regular"],
  warning: [Warning, "regular"],
  alert: [WarningCircle, "regular"],
  success: [CheckCircle, "fill"],
  film: [FilmStrip, "regular"],
  info: [Info, "regular"],
  shieldWarning: [ShieldWarning, "regular"],
  shieldCheck: [ShieldCheck, "regular"],
  signOut: [SignOut, "regular"],
  monitor: [Monitor, "regular"],
  phone: [DeviceMobile, "regular"],
  rewind: [ArrowCounterClockwise, "regular"],
  forward: [ArrowClockwise, "regular"],
  speed: [Gauge, "regular"],
  subtitles: [Subtitles, "regular"],
  subtitlesOff: [SubtitlesSlash, "regular"],
  refresh: [ArrowsClockwise, "regular"],
  copy: [Copy, "regular"],
  external: [ArrowSquareOut, "regular"],
  bank: [Bank, "regular"],
  qr: [QrCode, "regular"],
  member: [SealCheck, "fill"],
  sparkle: [Sparkle, "fill"],
  edit: [PencilSimple, "regular"],
  episodes: [ListNumbers, "regular"],
  toTop: [ArrowUp, "bold"],
} as const satisfies Record<string, readonly [PhosphorIcon, IconWeight]>;

export type IconName = keyof typeof registry;

export function Icon({
  name,
  size = 24,
  weight,
  className,
  label,
}: {
  name: IconName;
  /** Keep to the 4px grid. */
  size?: number;
  weight?: IconWeight;
  className?: string;
  label?: string;
}) {
  const [Component, defaultWeight] = registry[name];
  return (
    <Component
      size={size}
      weight={weight ?? defaultWeight}
      className={cn("shrink-0", className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}

/** The solid play triangle, nudged right so it sits optically centred inside round buttons. */
export function PlayGlyph({ size = 24, className }: { size?: number; className?: string }) {
  return <Icon name="play" size={size} className={cn("translate-x-[6%]", className)} />;
}
