import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from 'react';
import { FileUp, PenLine } from 'lucide-react';
import { BookEditorModal } from './components/BookEditorModal';
import { BookViewport } from './components/BookViewport';
import { BottomDock } from './components/BottomDock';
import { SAMPLE_BOOKS } from './data/presets';
import { soundEngine } from './three/soundEngine';
import { BindingFinishId, BookDocument, CameraPresetId } from './types/book';
import { convertPdfFileToBook, PdfLoadProgress } from './utils/pdfLoader';

export default function App() {
  const [book, setBook] = useState<BookDocument>(SAMPLE_BOOKS[0]);
  const [finishId, setFinishId] = useState<BindingFinishId>('midnight-linen');
  const [isOpen, setIsOpen] = useState<boolean>(true);
  const [spreadIndex, setSpreadIndex] = useState<number>(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('pov');
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [editorOpen, setEditorOpen] = useState<boolean>(false);

  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<PdfLoadProgress | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const dragCounterRef = useRef<number>(0);

  const sheetCount = Math.ceil(Math.max(book.pages.length, 2) / 2);

  const handleToggleOpen = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      soundEngine.playCoverToggle(next);
      return next;
    });
  }, []);

  const handlePrevSpread = useCallback(() => {
    if (!isOpen) {
      soundEngine.playCoverToggle(true);
      setIsOpen(true);
      return;
    }
    setSpreadIndex((prev) => {
      if (prev <= 0) return prev;
      soundEngine.playPageFlip('prev');
      return prev - 1;
    });
  }, [isOpen]);

  const handleNextSpread = useCallback(() => {
    if (!isOpen) {
      soundEngine.playCoverToggle(true);
      setIsOpen(true);
      return;
    }
    setSpreadIndex((prev) => {
      if (prev >= sheetCount) return prev;
      soundEngine.playPageFlip('next');
      return prev + 1;
    });
  }, [isOpen, sheetCount]);

  const handleSelectSpread = useCallback(
    (nextSpread: number) => {
      if (!isOpen) {
        setIsOpen(true);
      }
      if (nextSpread !== spreadIndex) {
        soundEngine.playPageFlip(nextSpread > spreadIndex ? 'next' : 'prev');
      }
      setSpreadIndex(nextSpread);
    },
    [isOpen, spreadIndex],
  );

  const handleSelectCamera = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleApplyBook = useCallback((updated: BookDocument) => {
    setBook(updated);
    const nextSheets = Math.ceil(Math.max(updated.pages.length, 2) / 2);
    setSpreadIndex((prev) => Math.min(prev, Math.min(1, nextSheets)));
    setIsOpen(true);
    soundEngine.playCoverToggle(true);
  }, []);

  const handleImportPdfFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setPdfError('Bitte wähle eine gültige PDF-Datei (.pdf) aus.');
      return;
    }

    setPdfError(null);
    setPdfProgress({ current: 1, total: 1 });
    try {
      const pdfBook = await convertPdfFileToBook(file, (p) => setPdfProgress(p));
      setBook(pdfBook);
      setSpreadIndex(0);
      setIsOpen(true);
      setCameraPreset('pov');
      setCameraTrigger((n) => n + 1);
      soundEngine.playCoverToggle(true);
    } catch {
      setPdfError('Die PDF-Datei konnte leider nicht geladen werden.');
    } finally {
      setPdfProgress(null);
    }
  }, []);

  const handleHeaderPdfInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleImportPdfFile(file);
    }
    e.target.value = '';
  };

  const handleDragEnter = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragCounterRef.current += 1;
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFile(true);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleImportPdfFile(file);
    }
  };

  // Keyboard shortcuts for ergonomic book reading & Zen mode (H)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editorOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextSpread();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevSpread();
      } else if (e.key === ' ') {
        e.preventDefault();
        handleToggleOpen();
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen, handleNextSpread, handlePrevSpread, handleToggleOpen]);

  return (
    <main
      className="relative w-screen h-screen overflow-hidden bg-[#13151a]"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Dedicated WebGL Container (isolated from React HUD siblings) */}
      <BookViewport
        book={book}
        finishId={finishId}
        isOpen={isOpen}
        spreadIndex={spreadIndex}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        onSpreadChange={setSpreadIndex}
        onOpenChange={setIsOpen}
      />

      {/* Minimal Top Overlay: Title on Left, Actions on Right */}
      <header className="fixed top-0 left-0 right-0 z-10 flex items-start justify-between gap-6 px-5 sm:px-7 py-5 pointer-events-none">
        <div className="pointer-events-auto max-w-md">
          <h1 className="font-display-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#f4f1ea] leading-tight">
            {book.title}
          </h1>
          <div className="flex items-center gap-2 text-xs text-[#9b968d] mt-0.5">
            <span>{book.author}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{book.pages.length} Seiten</span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#d9b56c] text-[#171410] hover:bg-[#e5c37c] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-within:outline-2 focus-within:outline-amber-300">
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>PDF laden</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleHeaderPdfInput}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#16181e]/92 border border-white/14 text-xs font-medium text-[#f4f1ea] hover:border-[#d9b56c]/60 hover:bg-[#1e212a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <PenLine className="w-3.5 h-3.5 text-[#d9b56c]" aria-hidden="true" />
            <span>Bearbeiten</span>
          </button>
        </div>
      </header>

      {/* Drag & Drop PDF Overlay */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0f1116]/88 border-2 border-dashed border-[#d9b56c] m-4 rounded-2xl pointer-events-none">
          <div className="text-center space-y-2 px-6">
            <FileUp className="w-10 h-10 text-[#d9b56c] mx-auto" aria-hidden="true" />
            <p className="font-display-serif text-2xl font-semibold text-[#f4f1ea]">
              PDF hier ablegen
            </p>
            <p className="text-xs text-[#b5afa4]">
              Wird sofort als 3D-Buch gebunden und in der POV-Ansicht geöffnet
            </p>
          </div>
        </div>
      )}

      {/* PDF Rendering Progress Overlay */}
      {pdfProgress && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#16181e] border border-white/14 p-6 text-center space-y-3 shadow-2xl">
            <h2 className="font-display-serif text-xl font-semibold text-[#f4f1ea]">
              PDF wird als 3D-Buch gebunden
            </h2>
            <p className="font-mono-tabular text-xs text-[#b5afa4]">
              Seite {pdfProgress.current} von {pdfProgress.total}
            </p>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#d9b56c] transition-all duration-150"
                style={{
                  width: `${Math.round((pdfProgress.current / Math.max(pdfProgress.total, 1)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* PDF Error Notice */}
      {pdfError && (
        <div className="fixed top-20 right-7 z-30 flex items-center gap-3 px-4 py-3 rounded-lg bg-[#2b181b] border border-[#d97777]/40 text-xs text-[#f5d5d5] shadow-xl">
          <span>{pdfError}</span>
          <button
            type="button"
            onClick={() => setPdfError(null)}
            className="text-[#f5d5d5] hover:text-white underline cursor-pointer"
          >
            Schließen
          </button>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <BottomDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        isOpen={isOpen}
        onToggleOpen={handleToggleOpen}
        spreadIndex={spreadIndex}
        sheetCount={sheetCount}
        onPrevSpread={handlePrevSpread}
        onNextSpread={handleNextSpread}
        onSelectSpread={handleSelectSpread}
        finishId={finishId}
        onSelectFinish={setFinishId}
        cameraPreset={cameraPreset}
        onSelectCamera={handleSelectCamera}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Text-to-3D-Book & PDF Editor Modal */}
      <BookEditorModal
        key={book.id}
        open={editorOpen}
        book={book}
        onClose={() => setEditorOpen(false)}
        onApplyBook={handleApplyBook}
        onImportPdfFile={(file) => void handleImportPdfFile(file)}
      />
    </main>
  );
}
