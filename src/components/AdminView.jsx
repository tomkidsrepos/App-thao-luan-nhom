import React, { useEffect, useState } from 'react';
import {
  Plus,
  Settings,
  QrCode,
  Lock,
  Unlock,
  MonitorPlay,
  FileDown,
  Printer,
  Trash2,
  Copy,
  Check,
  Pencil,
  Users,
  KeyRound,
  CheckSquare,
  Square,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  subscribeSessions,
  subscribeSubmissions,
  createOrUpdateSession,
  deleteSession,
  deleteSubmission,
  getAdminPin,
} from '../services/storageService';
import {
  exportSubmissionsToWord,
  enrichSubmissionsWithDuplicatePrefix,
  formatTime,
  formatDateTime,
} from '../utils/exportUtils';
import ProjectorView from './ProjectorView';
import SessionFormModal from './SessionFormModal';
import SettingsModal from './SettingsModal';

const ADMIN_AUTH_KEY = 'tln_admin_authed';

export default function AdminView({ onOpenStudentLink }) {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(ADMIN_AUTH_KEY) === '1');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sessionModalData, setSessionModalData] = useState(null); // null | { mode: 'create' | 'edit', session }
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [projectorItems, setProjectorItems] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Lắng nghe danh sách phiên
  useEffect(() => {
    if (!authed) return;
    const unsub = subscribeSessions((list) => {
      setSessions(list);
      setSelectedSessionId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        return list[0]?.id || '';
      });
    });
    return unsub;
  }, [authed, reloadKey]);

  // Lắng nghe bài nộp của phiên đang chọn
  useEffect(() => {
    if (!authed || !selectedSessionId) {
      setSubmissions([]);
      return;
    }
    setSelectedIds([]);
    const unsub = subscribeSubmissions(selectedSessionId, (items) => {
      setSubmissions(items);
    });
    return unsub;
  }, [authed, selectedSessionId, reloadKey]);

  const currentSession = sessions.find((s) => s.id === selectedSessionId) || null;

  const studentJoinUrl = currentSession
    ? `${window.location.origin}${window.location.pathname}?session=${currentSession.id}`
    : '';

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === getAdminPin()) {
      sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
      setAuthed(true);
      setPinError('');
    } else {
      setPinError('Mã PIN không đúng. Vui lòng thử lại.');
    }
  };

  const enrichedSubmissions = enrichSubmissionsWithDuplicatePrefix(submissions);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === enrichedSubmissions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(enrichedSubmissions.map((s) => s.id));
    }
  };

  const targetSubmissions =
    selectedIds.length > 0
      ? enrichedSubmissions.filter((s) => selectedIds.includes(s.id))
      : enrichedSubmissions;

  const handleCopyLink = async () => {
    if (!studentJoinUrl) return;
    try {
      await navigator.clipboard.writeText(studentJoinUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleToggleLock = async () => {
    if (!currentSession) return;
    await createOrUpdateSession({
      ...currentSession,
      isLocked: !currentSession.isLocked,
    });
  };

  const handleDeleteSession = async () => {
    if (!currentSession) return;
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa phiên "${currentSession.title}" (${currentSession.id}) và toàn bộ bài nộp bên trong?`
      )
    ) {
      return;
    }
    await deleteSession(currentSession.id);
    setSelectedSessionId('');
  };

  const handleDeleteSubmission = async (item) => {
    if (!window.confirm(`Xóa bài nộp của "${item.groupName}"?`)) return;
    await deleteSubmission(selectedSessionId, item.id);
    setSelectedIds((prev) => prev.filter((id) => id !== item.id));
  };

  const handleExportWord = async () => {
    if (targetSubmissions.length === 0) return;
    await exportSubmissionsToWord(currentSession, targetSubmissions);
  };

  const handleExportPdf = () => {
    if (targetSubmissions.length === 0) return;
    window.print();
  };

  // Màn hình khóa PIN Admin
  if (!authed) {
    return (
      <div className="max-w-sm mx-auto px-4 py-14">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Đăng nhập Giảng viên</h2>
          <p className="text-sm text-slate-500 mb-5">
            Nhập mã PIN quản trị để quản lý phiên thảo luận và trình chiếu. (Mặc định: <code>1234</code>)
          </p>
          <form onSubmit={handlePinSubmit} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Nhập mã PIN..."
              className="w-full px-4 py-3 text-center text-lg tracking-widest rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
              autoFocus
            />
            {pinError && <p className="text-xs text-rose-600 font-medium">{pinError}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition cursor-pointer"
            >
              Mở màn hình Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="no-print max-w-6xl mx-auto px-3 sm:px-6 py-5 space-y-5">
        {/* Thanh quản lý phiên */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
              <select
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="px-3.5 py-2 text-sm font-semibold rounded-xl border border-slate-300 bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none max-w-xs sm:max-w-md"
              >
                {sessions.length === 0 && <option value="">Chưa có phiên nào</option>}
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.id}] {s.title}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setSessionModalData({ mode: 'create', session: null })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tạo phiên mới
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentSession && (
                <>
                  <button
                    onClick={() => setShowQrModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-medium rounded-xl border border-indigo-200 transition cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    QR & Link nhóm
                  </button>

                  <button
                    onClick={handleToggleLock}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl border transition cursor-pointer ${
                      currentSession.isLocked
                        ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {currentSession.isLocked ? (
                      <>
                        <Lock className="w-4 h-4" /> Đang khóa
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4" /> Đang mở
                      </>
                    )}
                  </button>

                  <button
                    onClick={() =>
                      setSessionModalData({ mode: 'edit', session: currentSession })
                    }
                    title="Chỉnh sửa tên phiên, danh sách nhóm & câu hỏi cài sẵn"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 text-sm font-medium rounded-xl border border-slate-200 transition cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    Sửa phiên
                  </button>

                  <button
                    onClick={handleDeleteSession}
                    title="Xóa phiên này"
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl border border-slate-200 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}

              <button
                onClick={() => setShowSettingsModal(true)}
                title="Cài đặt PIN & Firebase"
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {currentSession && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Nhóm cài sẵn:{' '}
                  <strong className="text-slate-700">
                    {currentSession.presetGroups?.length || 0}
                  </strong>
                </span>
                <span>
                  Nhiệm vụ cài sẵn:{' '}
                  <strong className="text-slate-700">
                    {currentSession.presetTasks?.length || 0}
                  </strong>
                </span>
              </div>
              <button
                onClick={() => onOpenStudentLink?.(currentSession.id)}
                className="text-blue-600 hover:underline font-medium cursor-pointer"
              >
                Mở thử giao diện làm bài của phiên này →
              </button>
            </div>
          )}
        </div>

        {/* Thanh hành động trình chiếu & xuất file */}
        {currentSession && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleSelectAll}
                disabled={submissions.length === 0}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl disabled:opacity-40 cursor-pointer"
              >
                {selectedIds.length > 0 && selectedIds.length === submissions.length ? (
                  <CheckSquare className="w-4 h-4 text-blue-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                Chọn tất cả ({submissions.length})
              </button>
              {selectedIds.length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                  Đang chọn {selectedIds.length} nhóm
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setProjectorItems(targetSubmissions)}
                disabled={targetSubmissions.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
              >
                <MonitorPlay className="w-4 h-4" />
                {selectedIds.length > 1
                  ? `Chiếu so sánh (${selectedIds.length} nhóm)`
                  : selectedIds.length === 1
                  ? 'Chiếu nhóm đã chọn'
                  : `Chiếu tất cả (${submissions.length})`}
              </button>

              <button
                onClick={handleExportWord}
                disabled={targetSubmissions.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 disabled:opacity-40 text-blue-700 text-sm font-medium rounded-xl border border-blue-200 transition cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                Xuất Word
              </button>

              <button
                onClick={handleExportPdf}
                disabled={targetSubmissions.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-emerald-700 text-sm font-medium rounded-xl border border-emerald-200 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Xuất PDF / In
              </button>
            </div>
          </div>
        )}

        {/* Danh sách kết quả các nhóm */}
        {currentSession && submissions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-700 mb-1">
              Chưa có nhóm nào nộp bài
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              Hãy chiếu mã QR hoặc gửi link phòng <strong>{currentSession.id}</strong> cho học viên. Kết quả sẽ tự động hiện lên đây ngay khi các nhóm bấm gửi.
            </p>
            <button
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              Hiển thị mã QR tham gia
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrichedSubmissions.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`bg-white rounded-2xl shadow-sm border transition p-4 flex flex-col ${
                    isSelected
                      ? 'border-blue-500 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer shrink-0"
                      />
                      <span className="font-bold text-slate-900 text-base truncate">
                        {item.groupName}
                      </span>
                      {item.duplicatePrefix && item.deviceCode && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          TB:{item.deviceCode}
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-xs text-slate-400 mr-1">
                        {formatTime(item.updatedAt)}
                      </span>
                      <button
                        onClick={() => setProjectorItems([item])}
                        title="Chiếu riêng nhóm này lên máy chiếu"
                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                      >
                        <MonitorPlay className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteSubmission(item)}
                        title="Xóa bài nộp này"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {item.taskPrompt && (
                    <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 italic whitespace-pre-wrap">
                      {item.taskPrompt}
                    </div>
                  )}

                  <div className="mt-3 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed flex-1">
                    {item.content}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Vùng chỉ hiện khi Xuất PDF / In */}
      {currentSession && (
        <div className="print-only p-4">
          <h1 className="text-2xl font-bold text-center mb-1">{currentSession.title}</h1>
          <p className="text-xs text-center text-slate-600 mb-6">
            Mã phiên: {currentSession.id} | Xuất lúc: {formatDateTime(Date.now())} | Số nhóm:{' '}
            {targetSubmissions.length}
          </p>
          <div className="space-y-4">
            {targetSubmissions.map((item, idx) => (
              <div key={item.id} className="print-card rounded-xl p-4">
                <div className="flex justify-between items-baseline border-b border-slate-200 pb-2 mb-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {idx + 1}. {item.groupName}
                  </h2>
                  <span className="text-xs text-slate-500">
                    Cập nhật: {formatDateTime(item.updatedAt)}
                  </span>
                </div>
                {item.taskPrompt && (
                  <p className="text-xs italic text-slate-600 mb-2 whitespace-pre-wrap">
                    <strong>Yêu cầu / Câu hỏi:</strong> {item.taskPrompt}
                  </p>
                )}
                <div className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed">
                  {item.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal QR Code tham gia */}
      {showQrModal && currentSession && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 max-w-md w-full text-center relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-slate-900 mb-1">{currentSession.title}</h3>
            <p className="text-sm text-slate-500 mb-5">
              Quét mã QR bằng điện thoại để vào làm bài thảo luận nhóm
            </p>
            <div className="inline-block p-4 bg-white rounded-2xl border-2 border-slate-100 shadow-xs mb-4">
              <QRCodeSVG value={studentJoinUrl} size={220} level="M" />
            </div>
            <div className="text-2xl font-extrabold tracking-widest text-blue-600 mb-4">
              MÃ PHÒNG: {currentSession.id}
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2">
              <input
                type="text"
                readOnly
                value={studentJoinUrl}
                className="flex-1 bg-transparent text-xs text-slate-600 outline-none px-1"
              />
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg cursor-pointer shrink-0"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Đã chép' : 'Chép link'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal tạo / sửa phiên */}
      {sessionModalData && (
        <SessionFormModal
          initialSession={sessionModalData.session}
          onSave={async (data) => {
            const saved = await createOrUpdateSession(data);
            setSelectedSessionId(saved.id);
          }}
          onClose={() => setSessionModalData(null)}
        />
      )}

      {/* Modal cài đặt PIN & Firebase */}
      {showSettingsModal && (
        <SettingsModal
          onClose={() => setShowSettingsModal(false)}
          onConfigChanged={() => setReloadKey((k) => k + 1)}
        />
      )}

      {/* Chế độ Trình chiếu máy chiếu */}
      {projectorItems && (
        <ProjectorView
          session={currentSession}
          items={projectorItems}
          onClose={() => setProjectorItems(null)}
        />
      )}
    </>
  );
}
