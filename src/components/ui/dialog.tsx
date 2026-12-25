import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import * as React from 'react';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, cn, getModalGlassSurface } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

export const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

export interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  draggable?: boolean;
  closeLabel?: string;
  closeClassName?: string;
  overlayClassName?: string;
}

const INTERACTIVE_SELECTOR = 'button, input, textarea, select, a, [role="button"], [data-no-drag]';

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(
  (
    {
      className,
      children,
      draggable = true,
      closeLabel = 'Close',
      closeClassName,
      overlayClassName,
      style,
      onPointerDown,
      onDoubleClick,
      ...props
    },
    ref,
  ) => {
  const theme = useAppStore((s) => s.theme);
  const modalSurface = getModalGlassSurface(theme.glassMode, theme.cardOpacity, theme.glassBlur);
  const accent = ACCENT_PALETTES[theme.accentColor];
  const isLight = modalSurface.isLight;

  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const dragStateRef = React.useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    minOffsetX: number;
    maxOffsetX: number;
    minOffsetY: number;
    maxOffsetY: number;
  } | null>(null);

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [ref],
  );

  React.useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      const nextX = Math.max(drag.minOffsetX, Math.min(drag.maxOffsetX, drag.originX + dx));
      const nextY = Math.max(drag.minOffsetY, Math.min(drag.maxOffsetY, drag.originY + dy));
      setOffset({ x: nextX, y: nextY });
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    if (!draggable || event.button !== 0 || event.defaultPrevented) return;
    if (typeof window !== 'undefined' && window.innerWidth < 640) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (!target.closest('[data-dialog-drag-handle]')) return;
    if (target.closest(INTERACTIVE_SELECTOR)) return;

    const el = innerRef.current;
    const rect = el?.getBoundingClientRect();
    const vpW = window.innerWidth;
    const vpH = window.innerHeight;
    const width = rect?.width ?? 400;
    const height = rect?.height ?? 300;
    const maxOffsetX = Math.max(0, (vpW - width) / 2 + width * 0.25);
    const maxOffsetY = Math.max(0, (vpH - height) / 2 + Math.max(0, height - 80));

    dragStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
      minOffsetX: -maxOffsetX,
      maxOffsetX,
      minOffsetY: -Math.max(0, (vpH - height) / 2 - 12),
      maxOffsetY,
    };
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    onDoubleClick?.(event);
    if (!draggable) return;
    const target = event.target as HTMLElement | null;
    if (!target?.closest('[data-dialog-drag-handle]')) return;
    if (target.closest(INTERACTIVE_SELECTOR)) return;
    setOffset({ x: 0, y: 0 });
  };

  const hasCustomSurface = Boolean((props as Record<string, unknown>)['data-custom-theme-surface']);

  return (
    <DialogPortal>
      <DialogOverlay
        className={cn(isLight ? 'bg-slate-900/35' : 'bg-slate-950/65', overlayClassName)}
      />
      <DialogPrimitive.Content
        ref={setRefs}
        data-theme-surface={hasCustomSurface ? undefined : theme.glassMode}
        onPointerDown={handlePointerDown}
        onDoubleClick={handleDoubleClick}
        style={{
          backgroundColor: modalSurface.backgroundColor,
          backgroundImage: `radial-gradient(ellipse 85% 45% at 15% 0%, ${accent.hex}${isLight ? '20' : '1f'}, transparent 70%)`,
          backdropFilter: modalSurface.backdropFilter,
          WebkitBackdropFilter: modalSurface.WebkitBackdropFilter,
          borderColor: modalSurface.borderColor,
          boxShadow: modalSurface.boxShadow,
          ...style,
          left: offset.x === 0 ? '50%' : `calc(50% + ${offset.x}px)`,
          top: offset.y === 0 ? '50%' : `calc(50% + ${offset.y}px)`,
        }}
        className={cn(
          'fixed left-[50%] top-[50%] z-50 grid max-h-[88dvh] w-[calc(100%-1.5rem)] max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 overflow-y-auto rounded-2xl border p-4 shadow-2xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:w-[calc(100%-2rem)] sm:p-5',
          isLight ? 'text-slate-900' : 'text-slate-100',
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          title={closeLabel}
          className={cn(
            'absolute right-3.5 top-3.5 rounded-lg p-1.5 transition-colors focus:outline-none focus:ring-2',
            accent.ring,
            isLight
              ? 'text-slate-500 hover:bg-slate-900/10 hover:text-slate-900'
              : 'text-slate-400 hover:bg-white/10 hover:text-white',
            closeClassName,
          )}
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
  },
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-dialog-drag-handle="true"
      className={cn(
        'flex cursor-grab select-none flex-col space-y-1 pr-8 text-left active:cursor-grabbing',
        className,
      )}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center justify-end gap-2', className)}
      {...props}
    />
  );
}

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-base font-semibold leading-none tracking-tight text-slate-50', className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-xs text-slate-400', className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;
