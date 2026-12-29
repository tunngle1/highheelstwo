import React from 'react';
import { ExternalLink, X } from 'lucide-react';
import { LEGAL_DOCS, LegalDocId } from '../data/legalDocs';

interface LegalDocumentModalProps {
  docId: LegalDocId | null;
  onClose: () => void;
}

export const LegalDocumentModal: React.FC<LegalDocumentModalProps> = ({ docId, onClose }) => {
  if (!docId) return null;
  const doc = LEGAL_DOCS[docId];

  const handleOpenExternal = () => {
    if (!doc.externalUrl) return;
    const tgOpen = window.Telegram?.WebApp?.openLink;
    if (typeof tgOpen === 'function') {
      tgOpen(doc.externalUrl);
    } else {
      window.open(doc.externalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#111111]/55 backdrop-blur-xs sm:items-center sm:p-4"
      style={{
        paddingTop: 'calc(var(--hhc-top-inset, env(safe-area-inset-top, 0px)) + 12px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0"
        aria-label="Закрыть документ"
      />

      <div
        className="relative z-10 flex max-h-full w-full max-w-[640px] flex-col overflow-hidden rounded-t-[24px] bg-[#FAF8F6] shadow-club-floating sm:max-h-[88dvh] sm:rounded-[24px]"
        style={{
          paddingBottom: 'var(--hhc-bottom-inset, env(safe-area-inset-bottom, 0px))',
        }}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E5DFE2] bg-white px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[16px] font-extrabold leading-snug text-[#111111]">
              {doc.title}
            </h2>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#8E8589]">
              {doc.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DFE2] bg-[#FAF8F6] text-[#6F686C] transition-colors hover:text-[#111111]"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-y-contain px-5 py-4 text-[12.5px] leading-relaxed text-[#3E393C]">
          {doc.externalUrl && (
            <button
              type="button"
              onClick={handleOpenExternal}
              className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border border-[#E5DFE2] bg-white px-3.5 py-2 text-left text-[11.5px] font-semibold text-[#6F686C] transition-colors hover:text-[#111111]"
            >
              <span className="truncate">Открыть оригинал: {doc.externalUrl}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}

          {doc.sections.map((section, idx) => (
            <section key={idx} className="space-y-2">
              {section.heading && (
                <h3 className="text-[13px] font-extrabold leading-snug text-[#111111]">
                  {section.heading}
                </h3>
              )}
              {section.paragraphs.map((paragraph, pIdx) => (
                <p key={pIdx} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="shrink-0 border-t border-[#E5DFE2] bg-white px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[42px] w-full items-center justify-center rounded-full bg-[#ECE7EA] text-xs font-bold text-[#3E393C] transition-colors hover:bg-[#DFD8DC]"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
