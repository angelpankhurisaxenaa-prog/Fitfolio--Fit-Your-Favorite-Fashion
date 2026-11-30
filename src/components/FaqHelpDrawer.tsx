import { Fragment, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Loader2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { generateLocalFaqReply } from '../engine/localFaqAssistant';
import { FaqChatContext, FaqChatMessage } from '../types/fit';
import { LotusEmblem, ZariScallopBorder } from './DesiMotif';

interface FaqHelpDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: FaqChatContext;
}

interface StaticFaqItem {
  id: string;
  num: string;
  question: string;
  answer: string;
}

const OUT_OF_SCOPE_MARKERS = [
  "i'm fitfolio's sizing & fit assistant",
  'only help with women',
  'outside fitfolio',
  'only advise on fitfolio',
  'beyond the scope',
];

const QUICK_PROMPTS: string[] = [
  'How do I measure Bust, Waist & Hips accurately?',
  'Explain my current fit and tailoring verdict.',
  'How does the 6–8 cm Fair Alteration rule work?',
  'Where do I find the size chart on Amazon.in or Myntra?',
];

const STATIC_FAQS: StaticFaqItem[] = [
  {
    id: 'measure',
    num: '01',
    question: 'How should I measure Bust, Waist, and Hips?',
    answer:
      'Use a soft measuring tape parallel to the floor while standing naturally. Measure Bust across the fullest part of the chest and shoulder blades, Waist at your narrowest natural crease above the navel, and Hips around the widest seat/hip line with feet together.',
  },
  {
    id: 'units',
    num: '02',
    question: 'Can I enter sizes in inches instead of centimeters?',
    answer:
      'Yes. Use the [ cm | in ] toggle in Body Profile to switch units at any time—typed values convert automatically with a live opposite-unit preview. For garment charts, Auto-Detect converts any number under 60 from inches to cm (× 2.54) before calculating Ease.',
  },
  {
    id: 'sliders',
    num: '03',
    question: 'Why are there two fit preference sliders?',
    answer:
      'Body Profile sets your general baseline preference, while Garment Input lets you set a piece-specific target (such as Hugging for a kurta or Loose for an oversized top). The Fit Report always prioritizes your Garment Input slider over the baseline.',
  },
  {
    id: 'extraction',
    num: '04',
    question: 'Where do I find a size chart to screenshot on Amazon.in, Myntra, or Ajio?',
    answer:
      'On Amazon.in, scroll right below the price and colour options and tap the blue "Size Chart" link next to the size buttons (S–XL) to screenshot the Bust/Waist/Hips popup. On Myntra or Ajio, tap "Size Chart >" right above the size circles (XS–XXL) on the right side, then switch to the "Garment Measurement" tab (not "Body Measurement") before taking your screenshot. Upload or press Ctrl+V / Cmd+V in Step 02—inches convert automatically to cm (× 2.54).',
  },
  {
    id: 'wearability',
    num: '05',
    question: 'Why do Kurtis/Kurtas block negative ease while Tops allow -5 cm?',
    answer:
      'Woven fabrics used in Kurtis and Kurtas do not stretch, so any garment measurement smaller than your body (< 0 cm ease) causes seam strain and pulling. Knit Tops/T-shirts contain elastane/ribbed stretch that recovers comfortably down to -5.0 cm negative ease.',
  },
  {
    id: 'tailoring',
    num: '06',
    question: 'What is the difference between Fair and Major Alteration?',
    answer:
      'When a region is looser than the upper bound of your Desirable Target Ease Zone, Fitfolio tests a standard 6–8 cm tailor take-in (postTailorEase = currentEase − 7 cm). If that brings the region inside your target zone, it shows Fair Alteration; if it stays looser even after −7 cm, it flags Major Alteration Needed.',
  },
  {
    id: 'conflict',
    num: '07',
    question: 'What does Multi-Region Grade Conflict mean?',
    answer:
      'If sizing down to the next available smaller size would push your Bust or Hips below the minimum wearable threshold (< 0 cm woven or < -5 cm knit), Fitfolio advises buying the current size and applying the 6–8 cm Fair Alteration instead of sizing down.',
  },
];

function renderFormattedLine(line: string, keyPrefix: string) {
  const segments = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <Fragment key={keyPrefix}>
      {segments.map((seg, idx) => {
        if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
          return (
            <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
              {seg.slice(2, -2)}
            </strong>
          );
        }
        if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
          return (
            <code
              key={`${keyPrefix}-c-${idx}`}
              className="font-mono text-[11.5px] px-1 py-0.5 rounded bg-elevated text-ink"
            >
              {seg.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={`${keyPrefix}-t-${idx}`}>{seg}</Fragment>;
      })}
    </Fragment>
  );
}

function renderMessageText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={`sp-${idx}`} className="h-1" />;
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          const content = trimmed.replace(/^[-*•]\s+/, '');
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-0.5">
              <span className="text-zari select-none font-bold">•</span>
              <span>{renderFormattedLine(content, `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={`p-${idx}`}>{renderFormattedLine(trimmed, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export function FaqHelpDrawer({
  isOpen,
  onClose,
  context,
}: FaqHelpDrawerProps) {
  const [panelTab, setPanelTab] = useState<'chat' | 'faq'>('chat');
  const [messages, setMessages] = useState<FaqChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>('measure');

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && panelTab === 'chat') {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen, panelTab]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, errorMsg]);

  const requestAssistantReply = async (historyToSend: FaqChatMessage[]) => {
    setErrorMsg(null);
    setIsSending(true);
    setPanelTab('chat');

    const appendLocalFallback = () => {
      const localReply = generateLocalFaqReply(historyToSend, context);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: localReply,
        },
      ]);
    };

    try {
      const resp = await fetch('/api/faq-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyToSend.map((m) => ({ role: m.role, text: m.text })),
          context,
        }),
      });

      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      const rawText = await resp.text();
      const looksLikeHtml =
        contentType.includes('text/html') ||
        rawText.trimStart().startsWith('<');

      if (looksLikeHtml) {
        appendLocalFallback();
        return;
      }

      let data: { reply?: string; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { reply?: string; error?: string };
        } catch {
          data = {};
        }
      }

      if (!resp.ok || !data.reply) {
        appendLocalFallback();
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch {
      appendLocalFallback();
    } finally {
      setIsSending(false);
    }
  };

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg: FaqChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');
    await requestAssistantReply(nextHistory);
  };

  const handleRetryLast = () => {
    if (isSending || messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (last.role !== 'user') return;
    void requestAssistantReply(messages);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  const handleResetChat = () => {
    setMessages([]);
    setErrorMsg(null);
    setDraft('');
    inputRef.current?.focus();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Fitfolio Help and FAQ Side Assistant"
    >
      <button
        type="button"
        aria-label="Close help panel"
        onClick={onClose}
        className="fixed inset-0 bg-black/25 dark:bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      <aside className="relative z-10 w-full sm:w-[440px] max-w-full h-full bg-surface border-l border-zari/35 shadow-2xl flex flex-col">
        {/* Atelier Gradient Top Header */}
        <div className="bg-gradient-to-br from-lavender-soft/90 via-surface to-zari-soft/80 border-b border-hairline">
          <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl overflow-hidden border border-zari/55 bg-[#FAF8F5] shadow-xs flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/Screenshot_2026-11-28_003013_019acc8a.png"
                  alt="Fitfolio concierge emblem"
                  className="w-full h-full object-cover"
                />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-medium text-ink truncate leading-tight">
                  Fitfolio Help &amp; FAQ
                </h2>
                <p className="text-[11px] text-zari font-medium truncate">
                  Personalised Sizing Concierge
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && panelTab === 'chat' && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="p-2 rounded-lg border border-hairline bg-surface/80 text-muted hover:text-ink hover:border-zari/60 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Help & FAQ"
                className="p-2 rounded-lg border border-hairline bg-surface/80 text-muted hover:text-ink hover:border-zari/60 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Unboxed Active Context Metadata */}
          <div className="px-5 pb-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted tabular-nums">
            <span>{context.garment.category}</span>
            <span aria-hidden="true">·</span>
            <span>Size {context.garment.selectedSize}</span>
            <span aria-hidden="true">·</span>
            <span className="text-royal dark:text-lavender font-medium">
              {context.predictedFit}
            </span>
            <span aria-hidden="true">·</span>
            <span>Target {context.preferredFitLabel}</span>
          </div>

          <ZariScallopBorder />
        </div>

        {/* Segmented Mode Switch */}
        <div className="px-5 py-3 border-b border-hairline bg-canvas/70">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-elevated/80 border border-hairline">
            <button
              type="button"
              onClick={() => setPanelTab('chat')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                panelTab === 'chat'
                  ? 'bg-royal text-white shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Ask Assistant
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('faq')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                panelTab === 'faq'
                  ? 'bg-royal text-white shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Common FAQs ({STATIC_FAQS.length})
            </button>
          </div>
        </div>

        {panelTab === 'chat' ? (
          <>
            {/* Scrollable Conversation Area */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Atelier Welcome Card */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-lavender-soft/65 via-surface to-zari-soft/60 border border-zari/30 space-y-2">
                <div className="flex items-center gap-2">
                  <LotusEmblem className="w-4 h-4 text-zari shrink-0" />
                  <p className="font-display text-sm font-medium text-ink">
                    Namaste! How can I help with your fit?
                  </p>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Ask anything about Fitfolio body measurements, unit conversion,
                  size chart extraction, ease math, or tailoring verdicts for your
                  garment.
                </p>
              </div>

              {messages.length === 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-muted">
                    Suggested questions
                  </p>
                  <div className="space-y-2">
                    {QUICK_PROMPTS.map((q, idx) => (
                      <button
                        key={q}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendMessage(q)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl border border-hairline bg-canvas hover:border-zari/65 hover:bg-zari-soft/40 text-xs text-ink transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50 group"
                      >
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-zari font-semibold shrink-0 tabular-nums">
                            0{idx + 1}.
                          </span>
                          <span className="leading-snug">{q}</span>
                        </div>
                        <ChevronRight
                          className="w-3.5 h-3.5 text-muted group-hover:text-zari group-hover:translate-x-0.5 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const lowerMsg = msg.text.toLowerCase();
                const isOutOfScope =
                  msg.role === 'assistant' &&
                  OUT_OF_SCOPE_MARKERS.some((marker) =>
                    lowerMsg.includes(marker)
                  );

                return (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm px-4 py-2.5 bg-royal text-white shadow-xs">
                        <p className="text-[13px] leading-relaxed">{msg.text}</p>
                      </div>
                    ) : (
                      <div
                        className={`max-w-[90%] rounded-2xl rounded-bl-sm px-4 py-3 space-y-2 border ${
                          isOutOfScope
                            ? 'bg-zari-soft/65 border-zari/45 text-ink'
                            : 'bg-canvas border-hairline text-ink'
                        }`}
                      >
                        <div className="flex items-center gap-2 pb-1 border-b border-hairline/70">
                          <img
                            src="/assets/aistudio/Screenshot_2026-11-28_003013_019acc8a.png"
                            alt=""
                            aria-hidden="true"
                            className="w-4 h-4 rounded object-cover border border-zari/40 shrink-0"
                          />
                          <span className="text-[11px] font-medium text-muted">
                            Fitfolio Concierge
                          </span>
                        </div>
                        {renderMessageText(msg.text)}
                        {isOutOfScope && (
                          <p className="text-[11px] text-muted pt-0.5">
                            Try asking about measurements, Kurtis/Kurtas/Tops fit,
                            size charts, or tailoring adjustments.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {isSending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl rounded-bl-sm bg-canvas border border-hairline text-xs text-muted">
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin text-royal dark:text-lavender"
                      aria-hidden="true"
                    />
                    <span>Consulting Fitfolio concierge...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-soft border border-rose-tight/40 text-xs text-ink space-y-2.5"
                >
                  <p className="leading-relaxed">{errorMsg}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    {messages.length > 0 &&
                      messages[messages.length - 1].role === 'user' && (
                        <button
                          type="button"
                          disabled={isSending}
                          onClick={handleRetryLast}
                          className="px-3 py-1.5 rounded-lg bg-royal text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => setPanelTab('faq')}
                      className="text-xs font-semibold text-royal dark:text-lavender underline cursor-pointer"
                    >
                      Browse Common FAQs
                    </button>
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-hairline bg-surface space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Ask about fit, sizing, or tailoring..."
                  aria-label="Ask a Fitfolio FAQ question"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-xl bg-canvas border border-hairline text-ink placeholder:text-subtle focus:outline-none focus:border-royal dark:focus:border-lavender"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || isSending}
                  aria-label="Send question"
                  className="px-4 py-2.5 rounded-xl bg-royal text-white text-sm font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 transition-opacity shrink-0 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </div>
              <p className="text-[11px] text-subtle">
                Answers strictly about Fitfolio · Uses your active{' '}
                {context.garment.category} (Size {context.garment.selectedSize}).
              </p>
            </form>
          </>
        ) : (
          /* Editorial Numbered Common FAQs Accordion */
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
            {STATIC_FAQS.map((item) => {
              const expanded = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition-colors overflow-hidden ${
                    expanded
                      ? 'bg-canvas border-zari/50'
                      : 'bg-canvas/70 border-hairline hover:border-royal/50 dark:hover:border-lavender/50'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() =>
                      setOpenFaqId((prev) => (prev === item.id ? '' : item.id))
                    }
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-elevated/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] text-zari font-semibold shrink-0 tabular-nums">
                        {item.num}.
                      </span>
                      <span className="text-xs font-semibold text-ink leading-snug">
                        {item.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-muted shrink-0 transition-transform duration-150 ${
                        expanded ? 'rotate-180 text-zari' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {expanded && (
                    <div className="px-4 pb-3.5 pt-2 text-xs text-muted leading-relaxed border-t border-hairline/70">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setPanelTab('chat')}
                className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-lavender-soft to-zari-soft border border-zari/45 text-xs font-semibold text-ink inline-flex items-center justify-center gap-2 hover:border-royal transition-colors cursor-pointer"
              >
                <HelpCircle
                  className="w-4 h-4 text-royal dark:text-lavender"
                  aria-hidden="true"
                />
                <span>Have a custom sizing question? Ask Assistant</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
