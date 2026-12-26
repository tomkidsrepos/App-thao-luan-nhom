import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, MonitorPlay, Users, Loader2, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { subscribeSession, subscribeSubmissions } from '../services/storageService';
import { enrichSubmissionsWithDuplicatePrefix } from '../utils/exportUtils';
import ProjectorView from './ProjectorView';

export default function ProjectorPage({ sessionId }) {
  const [session, setSession] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(Boolean(sessionId));
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubSession = subscribeSession(sessionId, (data) => {
      setSession(data);
      setLoading(false);
    });
    const unsubSubs = subscribeSubmissions(sessionId, (items) => {
      setSubmissions(items);
    });
    return () => {
      unsubSession();
      unsubSubs();
    };
  }, [sessionId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
        <p className="text-sm text-slate-300">Đang kết nối màn hình trình chiếu...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center">
        <MonitorPlay className="w-12 h-12 text-slate-500 mb-3" />
        <h1 className="text-xl font-bold mb-1">Chưa chọn phiên trình chiếu</h1>
        <p className="text-sm text-slate-400">
          Hãy mở màn hình trình chiếu từ trang điều khiển của Giảng viên.
        </p>
      </div>
    );
  }

  const presentation = session.presentation || {};
  const studentJoinUrl = `${window.location.origin}${window.location.pathname}?session=${session.id}`;

  // Chế độ chiếu mã QR
  if (presentation.showQr) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col">
        <div className="px-6 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded bg-indigo-600 text-xs font-bold uppercase">
              Mã QR Tham gia
            </span>
            <span className="font-semibold text-sm sm:text-base">{session.title}</span>
          </div>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
            title="Toàn màn hình"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-2xl sm:text-4xl font-bold mb-2">{session.title}</h1>
          <p className="text-slate-300 text-base sm:text-lg mb-8">
            Quét mã QR bằng camera điện thoại để vào làm bài thảo luận nhóm
          </p>
          <div className="p-6 bg-white rounded-3xl shadow-2xl mb-6">
            <QRCodeSVG value={studentJoinUrl} size={300} level="M" />
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-widest text-blue-400 mb-3">
            MÃ PHÒNG: {session.id}
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800 text-slate-300 text-sm">
            <Users className="w-4 h-4 text-emerald-400" />
            Đã nhận: <strong className="text-white">{submissions.length}</strong> bài nộp
          </div>
        </div>
      </div>
    );
  }

  const enriched = enrichSubmissionsWithDuplicatePrefix(submissions);
  const selectedIds = presentation.submissionIds || [];
  const itemsToShow =
    presentation.active && selectedIds.length > 0
      ? selectedIds
          .map((id) => enriched.find((s) => s.id === id))
          .filter(Boolean)
      : [];

  // Nếu đang có bài được GV chọn chiếu -> hiển thị ProjectorView
  if (itemsToShow.length > 0) {
    return (
      <ProjectorView
        session={session}
        items={itemsToShow}
        externalFontScale={presentation.fontScale}
        hideCloseButton
      />
    );
  }

  // Màn hình chờ khi GV chưa bấm chiếu bài nào
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      <div className="px-6 py-3 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-0.5 rounded bg-blue-600 text-xs font-bold uppercase">
            Màn hình Máy chiếu
          </span>
          <span className="text-xs text-emerald-400 font-medium">
            ● Sẵn sàng nhận điều khiển từ Giảng viên
          </span>
        </div>
        <button
          onClick={toggleFullscreen}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
          title="Toàn màn hình"
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center mb-5">
          <MonitorPlay className="w-8 h-8" />
        </div>
        <div className="text-sm font-bold uppercase tracking-widest text-blue-400 mb-2">
          Phòng: {session.id}
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold max-w-4xl leading-tight mb-6">
          {session.title}
        </h1>
        <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-slate-800 border border-slate-700 text-slate-200 text-base">
          <Users className="w-5 h-5 text-emerald-400" />
          <span>
            Đã ghi nhận <strong className="text-white">{submissions.length}</strong> bài thảo luận
          </span>
        </div>
        <p className="mt-6 text-sm text-slate-400 flex items-center gap-1.5">
          <QrCode className="w-4 h-4" />
          Giảng viên chọn nhóm hoặc bấm "Chiếu QR" trên màn hình điều khiển để hiển thị tại đây.
        </p>
      </div>
    </div>
  );
}
