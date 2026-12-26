import React, { useState, useEffect } from 'react';
import { MessageSquareText, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import StudentView from './components/StudentView';
import AdminView from './components/AdminView';
import ProjectorPage from './components/ProjectorPage';
import { isFirebaseConfigured } from './services/firebase';

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const session = params.get('session')?.toUpperCase() || '';
  const modeParam = params.get('mode');
  const mode =
    modeParam === 'admin' ? 'admin' : modeParam === 'projector' ? 'projector' : 'student';
  return { session, mode };
}

export default function App() {
  const initial = getInitialParams();
  const [mode, setMode] = useState(initial.mode);
  const [sessionId, setSessionId] = useState(initial.session);
  const firebaseReady = isFirebaseConfigured();

  useEffect(() => {
    const url = new URL(window.location.href);
    if (mode === 'admin' || mode === 'projector') {
      url.searchParams.set('mode', mode);
    } else {
      url.searchParams.delete('mode');
    }
    if (sessionId) {
      url.searchParams.set('session', sessionId);
    } else {
      url.searchParams.delete('session');
    }
    window.history.replaceState({}, '', url.toString());
  }, [mode, sessionId]);

  if (mode === 'projector') {
    return <ProjectorPage sessionId={sessionId} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header gọn nhẹ */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <MessageSquareText className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm sm:text-base truncate">
              Thảo luận nhóm Online
            </span>
            {firebaseReady ? (
              <span
                title="Đã kết nối Firebase Firestore Realtime"
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                <Wifi className="w-3 h-3" /> Cloud Realtime
              </span>
            ) : (
              <span
                title="Đang chạy chế độ Demo cục bộ trên trình duyệt này"
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200"
              >
                <WifiOff className="w-3 h-3" /> Chế độ Demo (Offline)
              </span>
            )}
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl shrink-0">
            <button
              onClick={() => setMode('student')}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                mode === 'student'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Nhóm làm bài
            </button>
            <button
              onClick={() => setMode('admin')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                mode === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Giảng viên
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {mode === 'student' ? (
          <StudentView
            initialSessionId={sessionId}
            onChangeSession={(code) => setSessionId(code)}
          />
        ) : (
          <AdminView
            selectedSessionId={sessionId}
            onSelectSession={(code) => setSessionId(code)}
            onOpenStudentLink={(code) => {
              setSessionId(code);
              setMode('student');
            }}
          />
        )}
      </main>
    </div>
  );
}
