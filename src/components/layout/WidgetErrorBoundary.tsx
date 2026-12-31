import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/core/i18n';

interface WidgetErrorBoundaryProps {
  widgetId: string;
  widgetLabel?: string;
  onRemove?: (id: string) => void;
  children: ReactNode;
}

function WidgetErrorFallback({
  error,
  resetErrorBoundary,
  widgetId,
  widgetLabel,
  onRemove,
}: FallbackProps & {
  widgetId: string;
  widgetLabel?: string;
  onRemove?: (id: string) => void;
}) {
  const { t } = useI18n();
  const message = error instanceof Error ? error.message : t.errorBoundary.renderError;

  return (
    <div
      role="alert"
      className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-rose-400/35 bg-rose-950/35 p-4 text-center backdrop-blur-md"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-rose-200">
        <AlertTriangle className="h-4 w-4" />
        <span>
          {t.errorBoundary.faultTitle} · {widgetLabel ?? widgetId}
        </span>
      </div>
      <p className="line-clamp-2 max-w-xs text-xs text-rose-100/80">{message}</p>
      <div className="flex items-center gap-2">
        <Button
          size="icon"
          variant="secondary"
          onClick={resetErrorBoundary}
          title={t.errorBoundary.retry}
          aria-label={t.errorBoundary.retry}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        {onRemove ? (
          <Button
            size="icon"
            variant="destructive"
            onClick={() => onRemove(widgetId)}
            title={t.errorBoundary.remove}
            aria-label={t.errorBoundary.remove}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function WidgetErrorBoundary({
  widgetId,
  widgetLabel,
  onRemove,
  children,
}: WidgetErrorBoundaryProps) {
  return (
    <ErrorBoundary
      fallbackRender={(props) => (
        <WidgetErrorFallback
          {...props}
          widgetId={widgetId}
          widgetLabel={widgetLabel}
          onRemove={onRemove}
        />
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
