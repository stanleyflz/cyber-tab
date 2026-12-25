import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import * as React from 'react';
import { useAppStore } from '@/core/store/useAppStore';
import { ACCENT_PALETTES, cn, getModalGlassSurface } from '@/lib/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className,
    )}
    {...props}
  />
));
SheetOverlay.displayName = DialogPrimitive.Overlay.displayName;

export interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  closeLabel?: string;
}

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  SheetContentProps
>(({ className, children, closeLabel = 'Close', style, ...props }, ref) => {
  const theme = useAppStore((s) => s.theme);
  const surface = getModalGlassSurface(theme.glassMode, theme.cardOpacity, theme.glassBlur);
  const accent = ACCENT_PALETTES[theme.accentColor];
  const isLight = surface.isLight;

  return (
    <DialogPrimitive.Portal>
      <SheetOverlay className={isLight ? 'bg-slate-900/35' : 'bg-slate-950/60'} />
      <DialogPrimitive.Content
        ref={ref}
        data-theme-surface={theme.glassMode}
        style={{
          backgroundColor: surface.backgroundColor,
          backdropFilter: surface.backdropFilter,
          WebkitBackdropFilter: surface.WebkitBackdropFilter,
          borderColor: surface.borderColor,
          boxShadow: surface.boxShadow,
          ...style,
        }}
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full max-w-[440px] flex-col border-l shadow-2xl transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right data-[state=closed]:duration-200 data-[state=open]:duration-250',
          isLight ? 'text-slate-900' : 'text-slate-100',
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className={cn(
            'absolute right-4 top-4 rounded-lg p-1.5 transition-colors focus:outline-none focus:ring-2',
            accent.ring,
            isLight
              ? 'text-slate-500 hover:bg-slate-900/10 hover:text-slate-900'
              : 'text-slate-400 hover:bg-white/10 hover:text-white',
          )}
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
SheetContent.displayName = 'SheetContent';

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col space-y-1.5 border-b border-white/10 px-6 py-5 pr-12', className)}
      {...props}
    />
  );
}

export const SheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-lg font-semibold text-slate-50', className)}
    {...props}
  />
));
SheetTitle.displayName = DialogPrimitive.Title.displayName;

export const SheetDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-xs text-slate-400', className)}
    {...props}
  />
));
SheetDescription.displayName = DialogPrimitive.Description.displayName;
