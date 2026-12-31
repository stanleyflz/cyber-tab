import { AlertCircle, Check, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/core/i18n';
import { resolveWidgetMeta, widgetRegistry } from '@/core/registry';
import { useAppStore } from '@/core/store/useAppStore';
import { type WidgetAppearance, WidgetAppearanceSchema } from '@/types/schema';
import { WidgetAppearanceForm } from './WidgetAppearanceForm';

const JSON_PARSE_ERROR = Symbol('JSON_PARSE_ERROR');

function tryParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return JSON_PARSE_ERROR;
  }
}

export function WidgetSettingsModal() {
  const { locale, t } = useI18n();
  const widgetId = useAppStore((s) => s.activeWidgetSettingsId);
  const widgets = useAppStore((s) => s.widgets);
  const theme = useAppStore((s) => s.theme);
  const closeWidgetSettings = useAppStore((s) => s.closeWidgetSettings);
  const updateWidgetConfig = useAppStore((s) => s.updateWidgetConfig);
  const updateWidgetAppearance = useAppStore((s) => s.updateWidgetAppearance);
  const updateWidgetTitle = useAppStore((s) => s.updateWidgetTitle);

  const widget = widgetId ? widgets[widgetId] : undefined;
  const definition = widget ? widgetRegistry.get(widget.type) : undefined;
  const localizedMeta = definition ? resolveWidgetMeta(definition, locale, t) : undefined;
  const widgetName = localizedMeta?.name ?? definition?.name ?? widget?.type ?? '';

  const showCardAppearanceTab =
    definition?.supportsCardAppearance !== undefined
      ? definition.supportsCardAppearance
      : definition?.surface !== 'frameless';

  const [titleDraft, setTitleDraft] = useState('');
  const [configDraft, setConfigDraft] = useState<unknown>({});
  const [configDraftWidgetId, setConfigDraftWidgetId] = useState<string | null>(null);
  const [appearanceDraft, setAppearanceDraft] = useState<WidgetAppearance>(() =>
    WidgetAppearanceSchema.parse({}),
  );
  const [rawJsonDraft, setRawJsonDraft] = useState('{}');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!widget) return;
    setTitleDraft(widget.title ?? '');
    const resolved = widgetRegistry.resolveConfig(widget.type, widget.config);
    setConfigDraft(resolved);
    setConfigDraftWidgetId(widget.id);
    setRawJsonDraft(JSON.stringify(resolved, null, 2));
    setAppearanceDraft(WidgetAppearanceSchema.parse(widget.appearance ?? {}));
    setErrorMsg(null);
  }, [widget, definition]);

  const handleSave = () => {
    if (!widget) return;

    const appearanceParsed = WidgetAppearanceSchema.safeParse(appearanceDraft);
    if (!appearanceParsed.success) {
      setErrorMsg(t.widgetSettings.appearanceInvalid);
      return;
    }

    if (!definition) {
      try {
        const parsed = JSON.parse(rawJsonDraft) as Record<string, unknown>;
        updateWidgetTitle(widget.id, titleDraft);
        updateWidgetConfig(widget.id, parsed);
        updateWidgetAppearance(widget.id, appearanceParsed.data);
        toast.success(t.widgetSettings.savedToast);
        closeWidgetSettings();
      } catch {
        setErrorMsg(t.widgetSettings.jsonError);
      }
      return;
    }

    const candidate = definition.ConfigPanel ? configDraft : tryParseJson(rawJsonDraft);
    if (candidate === JSON_PARSE_ERROR) {
      setErrorMsg(t.widgetSettings.jsonError);
      return;
    }

    const validated = definition.configSchema.safeParse(candidate);
    if (!validated.success) {
      const first = validated.error.issues[0];
      setErrorMsg(
        `${t.widgetSettings.validationFail}${first?.path.join('.') || 'root'} - ${first?.message}`,
      );
      return;
    }

    updateWidgetTitle(widget.id, titleDraft);
    updateWidgetConfig(widget.id, validated.data as Record<string, unknown>);
    updateWidgetAppearance(widget.id, appearanceParsed.data);
    toast.success(t.widgetSettings.savedToast);
    closeWidgetSettings();
  };

  return (
    <Dialog
      open={Boolean(widget)}
      onOpenChange={(next) => (!next ? closeWidgetSettings() : undefined)}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{widgetName}</DialogTitle>
        </DialogHeader>

        {widget ? (
          showCardAppearanceTab ? (
            <Tabs defaultValue="content" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="content" className="gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {t.widgetSettings.tabContent}
                </TabsTrigger>
                <TabsTrigger value="appearance" className="gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.widgetSettings.tabAppearance}
                </TabsTrigger>
              </TabsList>

              <ScrollArea className="mt-3 max-h-[56vh] pr-2">
                <TabsContent value="content" className="mt-0 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="widget-title-input">{t.widgetSettings.displayName}</Label>
                    <Input
                      id="widget-title-input"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      placeholder={widgetName}
                      maxLength={60}
                    />
                  </div>

                  {definition?.ConfigPanel ? (
                    configDraftWidgetId === widget.id ? (
                      <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                        <definition.ConfigPanel
                          config={configDraft}
                          locale={locale}
                          onChange={(next) => {
                            setConfigDraft(next);
                            setErrorMsg(null);
                          }}
                        />
                      </div>
                    ) : null
                  ) : (
                    <div className="space-y-1.5">
                      <Label htmlFor="widget-json-editor">{t.widgetSettings.jsonConfig}</Label>
                      <Textarea
                        id="widget-json-editor"
                        value={rawJsonDraft}
                        onChange={(e) => {
                          setRawJsonDraft(e.target.value);
                          setErrorMsg(null);
                        }}
                        className="min-h-[200px]"
                      />
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="appearance" className="mt-0">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <WidgetAppearanceForm
                      appearance={appearanceDraft}
                      glassMode={theme.glassMode}
                      globalOpacity={theme.cardOpacity}
                      globalBlur={theme.glassBlur}
                      globalAccent={theme.accentColor}
                      onChange={(next) => {
                        setAppearanceDraft(next);
                        setErrorMsg(null);
                      }}
                    />
                  </div>
                </TabsContent>
              </ScrollArea>

              {errorMsg ? (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}
            </Tabs>
          ) : (
            <div className="w-full">
              <ScrollArea className="max-h-[60vh] pr-2">
                {definition?.ConfigPanel && configDraftWidgetId === widget.id ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <definition.ConfigPanel
                      config={configDraft}
                      locale={locale}
                      onChange={(next) => {
                        setConfigDraft(next);
                        setErrorMsg(null);
                      }}
                    />
                  </div>
                ) : null}
              </ScrollArea>

              {errorMsg ? (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}
            </div>
          )
        ) : null}

        <DialogFooter>
          <Button
            size="icon"
            variant="ghost"
            onClick={closeWidgetSettings}
            title={t.widgetSettings.cancel}
            aria-label={t.widgetSettings.cancel}
          >
            <X className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            onClick={handleSave}
            title={t.widgetSettings.save}
            aria-label={t.widgetSettings.save}
          >
            <Check className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
