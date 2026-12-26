import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Users,
} from 'lucide-react';
import { formatTime } from '../utils/exportUtils';

const CARD_ACCENTS = [
  'border-t-blue-600 bg-blue-50/40',
  'border-t-emerald-600 bg-emerald-50/40',
  'border-t-amber-600 bg-amber-50/40',
  'border-t-purple-600 bg-purple-50/40',
  'border-t-rose-600 bg-rose-50/40',
  'border-t-cyan-600 bg-cyan-50/40',
];

export default function ProjectorView({
  session,
  items,
  onClose,
  externalFontScale,
  hideCloseButton = false,
}) {
  const [internalFontScale, setInternalFontScale] = useState(1); // 0: nhỏ, 1: vừa, 2: lớn, 3: rất lớn
  const fontScale = typeof externalFontScale === 'number' ? externalFontScale : internalFontScale;
  const setFontScale = (updater) => {
    setInternalFontScale((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  };
  const [singleIndex, setSingleIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isSingleMode = items.length === 1;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        if (!document.fullscreenElement) onClose();
      } else if (isSingleMode && items.length > 1) {
        if (e.key === 'ArrowRight') setSingleIndex((i) => (i + 1) % items.length);
        if (e.key === 'ArrowLeft') setSingleIndex((i) => (i - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSingleMode, items.length, onClose]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const titleSizes = ['text-xl', 'text-2xl sm:text-3xl', 'text-3xl sm:text-4xl', 'text-4xl sm:text-5xl'];
  const bodySizes = ['text-base', 'text-lg sm:text-xl', 'text-xl sm:text-2xl', 'text-2xl sm:text-3xl'];
  const taskSizes = ['text-sm', 'text-base sm:text-lg', 'text-lg sm:text-xl', 'text-xl sm:text-2xl'];

  const gridColsClass =
    items.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : items.length === 3
      ? 'grid-cols-1 md:grid-cols-3'
      : items.length === 4
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 flex flex-col overflow-hidden">
      {/* Thanh điều khiển máy chiếu */}
      <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-0.5 rounded-md bg-blue-600 text-xs font-bold tracking-wider uppercase shrink-0">
            Trình chiếu
          </span>
          <h2 className="font-semibold text-sm sm:text-base truncate">
            {session?.title || 'Kết quả thảo luận'} ({items.length} nhóm)
          </h2>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setFontScale((s) => Math.max(0, s - 1))}
            disabled={fontScale === 0}
            title="Thu nhỏ chữ"
            className="p-2 rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setFontScale((s) => Math.min(3, s + 1))}
            disabled={fontScale === 3}
            title="Phóng to chữ"
            className="p-2 rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="p-2 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          {!hideCloseButton && onClose && (
            <button
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                onClose();
              }}
              className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-medium rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
              Đóng
            </button>
          )}
        </div>
      </div>

      {/* Nội dung trình chiếu */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {isSingleMode ? (
          <div className="max-w-5xl mx-auto h-full flex flex-col">
            {(() => {
              const item = items[singleIndex] || items[0];
              return (
                <div className="bg-white rounded-2xl shadow-md border border-slate-200 border-t-8 border-t-blue-600 p-6 sm:p-10 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                        <Users className="w-6 h-6" />
                      </div>
                      <h3 className={`font-bold text-slate-900 ${titleSizes[fontScale]}`}>
                        {item.groupName}
                      </h3>
                    </div>
                    <span className="text-sm text-slate-400 font-medium">
                      Cập nhật: {formatTime(item.updatedAt)}
                    </span>
                  </div>

                  {item.taskPrompt && (
                    <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Yêu cầu / Câu hỏi thảo luận
                      </div>
                      <p className={`text-slate-700 italic whitespace-pre-wrap ${taskSizes[fontScale]}`}>
                        {item.taskPrompt}
                      </p>
                    </div>
                  )}

                  <div className="flex-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
                      Kết quả thảo luận
                    </div>
                    <div
                      className={`text-slate-900 leading-relaxed whitespace-pre-wrap ${bodySizes[fontScale]}`}
                    >
                      {item.content}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className={`grid gap-4 sm:gap-5 h-full ${gridColsClass}`}>
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`bg-white rounded-2xl shadow-sm border border-slate-200 border-t-4 p-5 flex flex-col overflow-hidden ${
                  CARD_ACCENTS[idx % CARD_ACCENTS.length]
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 mb-3 shrink-0">
                  <h3 className={`font-bold text-slate-900 truncate ${titleSizes[Math.max(0, fontScale - 1)]}`}>
                    {item.groupName}
                  </h3>
                  <span className="text-xs text-slate-500 shrink-0">
                    {formatTime(item.updatedAt)}
                  </span>
                </div>

                {item.taskPrompt && (
                  <div className="mb-3 p-2.5 rounded-lg bg-white/80 border border-slate-200/80 shrink-0">
                    <p className={`text-slate-600 italic whitespace-pre-wrap ${taskSizes[Math.max(0, fontScale - 1)]}`}>
                      {item.taskPrompt}
                    </p>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto pr-1">
                  <div
                    className={`text-slate-900 leading-relaxed whitespace-pre-wrap ${bodySizes[Math.max(0, fontScale - 1)]}`}
                  >
                    {item.content}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Điều hướng nếu xem 1 nhóm trong nhiều nhóm (dự phòng) */}
      {isSingleMode && items.length > 1 && (
        <div className="bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-center gap-4">
          <button
            onClick={() => setSingleIndex((i) => (i - 1 + items.length) % items.length)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Nhóm trước
          </button>
          <span className="text-sm text-slate-600">
            {singleIndex + 1} / {items.length}
          </span>
          <button
            onClick={() => setSingleIndex((i) => (i + 1) % items.length)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-medium cursor-pointer"
          >
            Nhóm sau <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
