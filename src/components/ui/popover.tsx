import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as React from 'react';
import { useAppStore } from '@/core/store/useAppStore';
import { cn, getModalGlassSurface } from '@/lib/utils';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'start', sideOffset = 8, style, ...props }, ref) => {
  const theme = useAppStore((s) => s.theme);
  const surface = getModalGlassSurface(theme.glassMode, theme.cardOpacity, theme.glassBlur);

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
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
          'z-[70] w-64 rounded-xl border p-3 shadow-2xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          surface.isLight ? 'text-slate-900' : 'text-slate-100',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
});
PopoverContent.displayName = PopoverPrimitive.Content.displayName;
