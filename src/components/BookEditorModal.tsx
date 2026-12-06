import { ChangeEvent, useState } from 'react';
import { FileText, FileUp, ImagePlus, Plus, Trash2, Wand2, X } from 'lucide-react';
import { paginateTextToPages, SAMPLE_BOOKS } from '../data/presets';
import { BookDocument, BookPageData } from '../types/book';

interface BookEditorModalProps {
  open: boolean;
  book: BookDocument;
  onClose: () => void;
  onApplyBook: (updated: BookDocument) => void;
  onImportPdfFile: (file: File) => void;
}

export function BookEditorModal({
  open,
  book,
  onClose,
  onApplyBook,
  onImportPdfFile,
}: BookEditorModalProps) {
  const [tab, setTab] = useState<'pdf' | 'quick' | 'pages' | 'presets'>('pdf');
  const [draftTitle, setDraftTitle] = useState(book.title);
  const [draftSubtitle, setDraftSubtitle] = useState(book.subtitle);
  const [draftAuthor, setDraftAuthor] = useState(book.author);
  const [draftEdition, setDraftEdition] = useState(book.edition);
  const [draftBlurb, setDraftBlurb] = useState(book.blurb);
  const [draftCoverImg, setDraftCoverImg] = useState<string | undefined>(
    book.coverImageUrl,
  );
  const [draftPages, setDraftPages] = useState<BookPageData[]>(book.pages);
  const [rawImportText, setRawImportText] = useState(() =>
    book.pages
      .map((p) => (p.chapterTitle ? `# ${p.chapterTitle}\n${p.body}` : p.body))
      .filter(Boolean)
      .join('\n\n'),
  );

  if (!open) return null;

  const handlePdfInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onClose();
    onImportPdfFile(file);
  };

  const handleCoverUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftCoverImg(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePageImageUpload = (
    pageIndex: number,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const result = reader.result;
        setDraftPages((prev) =>
          prev.map((p, idx) =>
            idx === pageIndex ? { ...p, customImageUrl: result } : p,
          ),
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutoPaginate = () => {
    const generated = paginateTextToPages(rawImportText);
    setDraftPages(generated);
    setTab('pages');
  };

  const handleApplyQuickAndBuild = () => {
    const pagesToUse =
      tab === 'quick' ? paginateTextToPages(rawImportText) : draftPages;
    onApplyBook({
      id: `custom-${Date.now()}`,
      title: draftTitle.trim() || 'Unbenanntes Buch',
      subtitle: draftSubtitle.trim(),
      author: draftAuthor.trim() || 'Unbekannt',
      edition: draftEdition.trim() || 'Ausgabe 2026',
      blurb: draftBlurb.trim(),
      coverImageUrl: draftCoverImg,
      pages: pagesToUse,
    });
    onClose();
  };

  const handleSelectPreset = (preset: BookDocument) => {
    setDraftTitle(preset.title);
    setDraftSubtitle(preset.subtitle);
    setDraftAuthor(preset.author);
    setDraftEdition(preset.edition);
    setDraftBlurb(preset.blurb);
    setDraftCoverImg(preset.coverImageUrl);
    setDraftPages(preset.pages);
    setRawImportText(
      preset.pages
        .map((p) => (p.chapterTitle ? `# ${p.chapterTitle}\n${p.body}` : p.body))
        .filter(Boolean)
        .join('\n\n'),
    );
    onApplyBook(preset);
    onClose();
  };

  const updatePage = (index: number, patch: Partial<BookPageData>) => {
    setDraftPages((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    );
  };

  const addPagePair = () => {
    setDraftPages((prev) => [
      ...prev,
      {
        id: `page-${Date.now()}-a`,
        runningHeader: draftTitle.toUpperCase(),
        body: 'Neuer Seiteninhalt...',
      },
      {
        id: `page-${Date.now()}-b`,
        runningHeader: draftTitle.toUpperCase(),
        body: '',
      },
    ]);
  };

  const removePage = (index: number) => {
    if (draftPages.length <= 2) return;
    setDraftPages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#16181e] border border-white/14 text-[#f4f1ea] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2
              id="editor-modal-title"
              className="font-display-serif text-2xl font-semibold tracking-tight"
            >
              PDF &amp; Buchinhalt gestalten
            </h2>
            <p className="text-xs text-[#9b968d] mt-0.5">
              PDF-Datei direkt als 3D-Buch binden, eigenen Text einfügen oder Vorlage wählen
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Editor schließen"
            className="p-2 rounded-lg text-[#9b968d] hover:text-[#f4f1ea] hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-white/8 bg-[#13151a] overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('pdf')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'pdf'
                ? 'bg-[#2a2e38] text-[#f4f1ea]'
                : 'text-[#9b968d] hover:text-[#e6e1d6]'
            }`}
          >
            PDF importieren
          </button>
          <button
            type="button"
            onClick={() => setTab('quick')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'quick'
                ? 'bg-[#2a2e38] text-[#f4f1ea]'
                : 'text-[#9b968d] hover:text-[#e6e1d6]'
            }`}
          >
            Text zu Buch
          </button>
          <button
            type="button"
            onClick={() => setTab('pages')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'pages'
                ? 'bg-[#2a2e38] text-[#f4f1ea]'
                : 'text-[#9b968d] hover:text-[#e6e1d6]'
            }`}
          >
            Einband &amp; Seiten ({draftPages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('presets')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'presets'
                ? 'bg-[#2a2e38] text-[#f4f1ea]'
                : 'text-[#9b968d] hover:text-[#e6e1d6]'
            }`}
          >
            Bibliothek-Vorlagen
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto atelier-scroll p-6 space-y-5">
          {tab === 'pdf' && (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center gap-3 p-10 rounded-xl border border-dashed border-white/20 bg-[#1a1d24] hover:border-[#d9b56c]/60 hover:bg-[#1e222b] transition-colors cursor-pointer text-center">
                <FileUp className="w-8 h-8 text-[#d9b56c]" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="text-sm font-medium text-[#f4f1ea]">
                    PDF-Datei auswählen oder per Drag &amp; Drop auf die 3D-Bühne ziehen
                  </div>
                  <p className="text-xs text-[#9b968d]">
                    Jede PDF-Seite wird direkt in hoher Auflösung auf die gebogenen 3D-Buchseiten gerendert und in der POV-Ansicht geöffnet.
                  </p>
                </div>
                <span className="mt-1 px-4 py-2 rounded-lg bg-[#d9b56c] text-[#171410] text-xs font-semibold">
                  PDF-Datei wählen
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfInput}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {tab === 'quick' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#b8b2a6]">Buchtitel</span>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1d2028] border border-white/12 text-sm text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#b8b2a6]">Autor / Verfasser</span>
                  <input
                    type="text"
                    value={draftAuthor}
                    onChange={(e) => setDraftAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1d2028] border border-white/12 text-sm text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#b8b2a6]">Untertitel</span>
                <input
                  type="text"
                  value={draftSubtitle}
                  onChange={(e) => setDraftSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1d2028] border border-white/12 text-sm text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                />
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#b8b2a6]">
                    Manuskript oder Notizen (Überschriften mit # beginnen)
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoPaginate}
                    className="inline-flex items-center gap-1.5 text-xs text-[#e5c176] hover:text-[#f2d694] cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Seiten-Vorschau umbrechen</span>
                  </button>
                </div>
                <textarea
                  rows={10}
                  value={rawImportText}
                  onChange={(e) => setRawImportText(e.target.value)}
                  placeholder="# Erstes Kapitel&#10;Füge hier einen beliebigen Text, eine Geschichte oder Notizen ein..."
                  className="w-full px-3.5 py-3 rounded-lg bg-[#1d2028] border border-white/12 text-sm leading-relaxed text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c] atelier-scroll"
                />
              </div>
            </div>
          )}

          {tab === 'pages' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-white/10">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#b8b2a6]">Ausgabe / Verlag</span>
                  <input
                    type="text"
                    value={draftEdition}
                    onChange={(e) => setDraftEdition(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1d2028] border border-white/12 text-sm text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[#b8b2a6] block">
                    Titelbild auf Einband (optional)
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1d2028] border border-white/12 text-xs text-[#e6e1d6] hover:bg-[#252934] cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{draftCoverImg ? 'Bild ersetzen' : 'Bild hochladen'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>
                    {draftCoverImg && (
                      <button
                        type="button"
                        onClick={() => setDraftCoverImg(undefined)}
                        className="px-2.5 py-2 rounded-lg text-xs text-[#c78080] hover:bg-white/6 cursor-pointer"
                      >
                        Entfernen
                      </button>
                    )}
                  </div>
                </div>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-[#b8b2a6]">Klappentext (Rückseite)</span>
                  <textarea
                    rows={2}
                    value={draftBlurb}
                    onChange={(e) => setDraftBlurb(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1d2028] border border-white/12 text-sm text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                  />
                </label>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-[#e6e1d6]">
                    Seiteninhalte ({draftPages.length} Seiten)
                  </h3>
                  <button
                    type="button"
                    onClick={addPagePair}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#232732] border border-white/12 text-xs font-medium hover:bg-[#2d3240] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Blatt hinzufügen</span>
                  </button>
                </div>

                {draftPages.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-lg bg-[#1b1e26] border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular text-xs text-[#9b968d]">
                        Seite {idx + 1} · {idx % 2 === 0 ? 'Vorderseite (Rechts)' : 'Rückseite (Links)'}
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-xs text-[#cfc9bd] hover:text-white cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{p.customImageUrl ? 'Foto ändern' : 'Foto'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePageImageUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                        {draftPages.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removePage(idx)}
                            aria-label={`Seite ${idx + 1} löschen`}
                            className="p-1 text-[#9b968d] hover:text-[#e07a7a] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={p.chapterTitle || ''}
                        onChange={(e) =>
                          updatePage(idx, { chapterTitle: e.target.value })
                        }
                        placeholder="Kapitelüberschrift (optional)"
                        className="px-3 py-1.5 rounded-md bg-[#14161c] border border-white/10 text-xs text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                      />
                      <select
                        value={p.illustration || 'none'}
                        onChange={(e) =>
                          updatePage(idx, {
                            illustration: e.target.value as BookPageData['illustration'],
                          })
                        }
                        className="px-3 py-1.5 rounded-md bg-[#14161c] border border-white/10 text-xs text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                      >
                        <option value="none">Ohne Vignette</option>
                        <option value="compass">Kompass-Vignette</option>
                        <option value="architecture">Architektur-Skizze</option>
                        <option value="botanical">Botanische Zeichnung</option>
                        <option value="orbit">Planetenbahn</option>
                      </select>
                    </div>

                    <textarea
                      rows={3}
                      value={p.body}
                      onChange={(e) => updatePage(idx, { body: e.target.value })}
                      placeholder="Seitentext..."
                      className="w-full px-3 py-2 rounded-md bg-[#14161c] border border-white/10 text-xs leading-relaxed text-[#f4f1ea] focus:outline-none focus:border-[#d9b56c]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'presets' && (
            <div className="grid grid-cols-1 gap-3">
              {SAMPLE_BOOKS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className="text-left p-4 rounded-lg bg-[#1b1e26] border border-white/10 hover:border-[#d9b56c]/55 hover:bg-[#20242e] transition-colors flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#9b968d]">
                      <span>{preset.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{preset.pages.length} Seiten</span>
                    </div>
                    <h3 className="font-display-serif text-xl font-semibold text-[#f4f1ea]">
                      {preset.title}
                    </h3>
                    <p className="text-xs text-[#a6a095] line-clamp-2">
                      {preset.subtitle}
                    </p>
                  </div>
                  <FileText className="w-5 h-5 text-[#d9b56c] shrink-0 mt-1" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/10 bg-[#13151a]">
          <span className="text-xs text-[#8f8980]">
            Tipp: Klicke direkt auf die linke oder rechte Buchseite zum Blättern.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#b5afa4] hover:text-[#f4f1ea] hover:bg-white/6 transition-colors cursor-pointer"
            >
              Abbrechen
            </button>
            {(tab === 'quick' || tab === 'pages') && (
              <button
                type="button"
                onClick={handleApplyQuickAndBuild}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#d9b56c] text-[#171410] hover:bg-[#e7c47c] transition-colors cursor-pointer"
              >
                Als 3D-Buch binden
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
