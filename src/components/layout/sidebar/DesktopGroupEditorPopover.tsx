import { Check, X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/core/i18n';
import { cn } from '@/lib/utils';
import type { DesktopIconName } from '@/types/schema';
import { DESKTOP_ICON_ORDER, DESKTOP_ICONS } from './desktopIcons';

interface DesktopGroupEditorPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  side?: 'right' | 'left' | 'bottom' | 'top';
  initialName?: string;
  initialIcon?: DesktopIconName;
  onSave: (name: string, icon: DesktopIconName) => void;
  children?: ReactNode;
}

export function DesktopGroupEditorPopover({
  open,
  onOpenChange,
  mode,
  side = 'right',
  initialName = '',
  initialIcon = 'home',
  onSave,
  children,
}: DesktopGroupEditorPopoverProps) {
  const { t } = useI18n();
  const [name, setName] = useState(initialName);
  const [selectedIcon, setSelectedIcon] = useState<DesktopIconName>(initialIcon);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setSelectedIcon(initialIcon);
    setErrorMsg(null);
  }, [open, initialName, initialIcon]);

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg(t.sidebar.nameRequired);
      return;
    }
    onSave(trimmed.slice(0, 20), selectedIcon);
    onOpenChange(false);
  };

  // IME-safe Enter submit
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      handleSubmit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onOpenChange(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {children ? <PopoverTrigger asChild>{children}</PopoverTrigger> : null}
      <PopoverContent
        side={side}
        align="center"
        sideOffset={14}
        className="w-[320px] rounded-2xl border border-white/15 bg-slate-900/82 p-5 text-slate-100 shadow-2xl backdrop-blur-2xl"
      >
        <h3 className="mb-3.5 text-base font-medium text-white">
          {mode === 'create' ? t.sidebar.addGroup : t.sidebar.editGroup}
        </h3>

        {/* 7x4 Icon Picker Grid matching screenshot */}
        <div className="mb-4 grid grid-cols-7 gap-1.5">
          {DESKTOP_ICON_ORDER.map((iconName) => {
            const Icon = DESKTOP_ICONS[iconName];
            const active = selectedIcon === iconName;
            return (
              <button
                key={iconName}
                type="button"
                aria-label={iconName}
                onClick={() => setSelectedIcon(iconName)}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-xl border transition-all',
                  active
                    ? 'border-sky-400/75 bg-sky-500/20 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                    : 'border-transparent text-slate-300 hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            );
          })}
        </div>

        {/* Name Input */}
        <div className="mb-3.5 space-y-1.5">
          <input
            id="desktop-group-name-input"
            type="text"
            autoFocus
            value={name}
            maxLength={20}
            aria-label={t.sidebar.nameLabel}
            onChange={(e) => {
              setName(e.target.value);
              setErrorMsg(null);
            }}
            onKeyDown={handleKeyDown}
            onContextMenu={(e) => e.stopPropagation()}
            placeholder={t.sidebar.namePlaceholder}
            className="h-9 w-full rounded-full border border-white/15 bg-white/10 px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400/65 focus:outline-none focus:ring-2 focus:ring-sky-400/25"
          />
          {errorMsg ? <p className="text-[11px] text-rose-300">{errorMsg}</p> : null}
        </div>

        {/* Actions: Icon-only Save + Cancel */}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            title={t.sidebar.cancel}
            aria-label={t.sidebar.cancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-slate-200 transition-colors hover:bg-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            title={t.sidebar.save}
            aria-label={t.sidebar.save}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500 text-white shadow-sm transition-colors hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <Check className="h-4 w-4" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
