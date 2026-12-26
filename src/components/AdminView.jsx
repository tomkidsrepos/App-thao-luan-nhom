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
  Filter,
  ArrowUpDown,
  ChevronDown,
  Shield,
  LogOut,
  UserCog,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  MonitorOff,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  subscribeSessions,
  subscribeSubmissions,
  createOrUpdateSession,
  deleteSession,
  deleteSubmission,
  authenticateAccount,
  updatePresentationState,
} from '../services/storageService';
import {
  exportSubmissionsToWord,
  enrichSubmissionsWithDuplicatePrefix,
  sortSubmissions,
  formatTime,
  formatDateTime,
} from '../utils/exportUtils';
import ProjectorView from './ProjectorView';
import SessionFormModal from './SessionFormModal';
import SettingsModal from './SettingsModal';
import TeacherManagerModal from './TeacherManagerModal';

const AUTH_USER_KEY = 'tln_auth_user';

export default function AdminView({
  selectedSessionId: propSelectedSessionId,
  onSelectSession,
  onOpenStudentLink,
}) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const raw = sessionStorage.getItem(AUTH_USER_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return null;
  });

  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginSecret, setLoginSecret] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [allSessions, setAllSessions] = useState([]);
  const [internalSessionId, setInternalSessionId] = useState(propSelectedSessionId || '');
  const selectedSessionId =
    propSelectedSessionId !== undefined ? propSelectedSessionId : internalSessionId;

  const setSelectedSessionId = (nextId) => {
    setInternalSessionId(nextId);
    onSelectSession?.(nextId);
  };

  const [submissions, setSubmissions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sessionModalData, setSessionModalData] = useState(null); // null | { mode: 'create' | 'edit', session }
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTeacherManager, setShowTeacherManager] = useState(false);
  const [projectorItems, setProjectorItems] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('time_desc');
  const [showWordMenu, setShowWordMenu] = useState(false);
  const [projectorTabOpened, setProjectorTabOpened] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  // Lọc phiên theo quyền: Admin thấy tất cả, Giảng viên chỉ thấy phiên do mình tạo
  const sessions = currentUser
    ? isAdmin
      ? allSessions
      : allSessions.filter((s) => s.ownerId === currentUser.username)
    : [];

  // Lắng nghe danh sách phiên
  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeSessions((list) => {
      setAllSessions(list);
    });
    return unsub;
  }, [currentUser, reloadKey]);

  // Tự động chọn phiên hợp lệ đầu tiên & đồng bộ lên App.jsx
  useEffect(() => {
    if (!currentUser) return;
    if (sessions.length === 0) {
      if (selectedSessionId) setSelectedSessionId('');
      return;
    }
    if (!selectedSessionId || !sessions.some((s) => s.id === selectedSessionId)) {
      setSelectedSessionId(sessions[0].id);
    }
  }, [currentUser, allSessions, selectedSessionId]);

  // Lắng nghe bài nộp của phiên đang chọn
  useEffect(() => {
    if (!currentUser || !selectedSessionId) {
      setSubmissions([]);
      return;
    }
    setSelectedIds([]);
    setGroupFilter('ALL');
    const unsub = subscribeSubmissions(selectedSessionId, (items) => {
      setSubmissions(items);
    });
    return unsub;
  }, [currentUser, selectedSessionId, reloadKey]);

  const currentSession = sessions.find((s) => s.id === selectedSessionId) || null;

  const studentJoinUrl = currentSession
    ? `${window.location.origin}${window.location.pathname}?session=${currentSession.id}`
    : '';

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const user = await authenticateAccount(loginUsername, loginSecret);
      sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      setCurrentUser(user);
      setLoginSecret('');
    } catch (err) {
      setLoginError(err.message || 'Đăng nhập thất bại.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_USER_KEY);
    setCurrentUser(null);
    setAllSessions([]);
    setSubmissions([]);
  };

  const enrichedSubmissions = enrichSubmissionsWithDuplicatePrefix(submissions);

  // Thống kê danh sách tên nhóm duy nhất để lọc nhanh
  const groupFilterOptions = (() => {
    const map = new Map();
    enrichedSubmissions.forEach((item) => {
      const label = (item.rawGroupName || 'Nhóm chưa đặt tên').trim();
      const key = label.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { key, label, count: 0 });
      }
      map.get(key).count += 1;
    });
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, 'vi', { numeric: true, sensitivity: 'base' })
    );
  })();

  const activeFilterKey =
    groupFilter === 'ALL' || groupFilterOptions.some((g) => g.key === groupFilter)
      ? groupFilter
      : 'ALL';

  const filteredSubmissions =
    activeFilterKey === 'ALL'
      ? enrichedSubmissions
      : enrichedSubmissions.filter(
          (item) => (item.rawGroupName || '').trim().toLowerCase() === activeFilterKey
        );

  const visibleSubmissions = sortSubmissions(filteredSubmissions, sortBy);

  const allVisibleSelected =
    visibleSubmissions.length > 0 &&
    visibleSubmissions.every((item) => selectedIds.includes(item.id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const visibleIds = visibleSubmissions.map((s) => s.id);
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const targetSubmissions =
    selectedIds.length > 0
      ? sortSubmissions(
          enrichedSubmissions.filter((s) => selectedIds.includes(s.id)),
          sortBy
        )
      : visibleSubmissions;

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

  const handleExportWord = async (exportSortMode) => {
    setShowWordMenu(false);
    if (targetSubmissions.length === 0) return;
    await exportSubmissionsToWord(currentSession, targetSubmissions, exportSortMode);
  };

  const handleExportPdf = () => {
    if (targetSubmissions.length === 0) return;
    window.print();
  };

  const presentationState = currentSession?.presentation || {
    active: false,
    showQr: false,
    submissionIds: [],
    fontScale: 1,
  };

  const handleOpenProjectorTab = () => {
    if (!currentSession) return;
    const url = `${window.location.origin}${window.location.pathname}?mode=projector&session=${currentSession.id}`;
    window.open(url, `projector_${currentSession.id}`);
    setProjectorTabOpened(true);
  };

  const handleProjectItems = async (itemsToShow) => {
    if (!currentSession || !itemsToShow || itemsToShow.length === 0) return;
    await updatePresentationState(currentSession.id, {
      active: true,
      showQr: false,
      submissionIds: itemsToShow.map((i) => i.id),
      fontScale: typeof presentationState.fontScale === 'number' ? presentationState.fontScale : 1,
    });
    if (!projectorTabOpened) {
      setProjectorItems(itemsToShow);
    }
  };

  const handleToggleProjectorQr = async () => {
    if (!currentSession) return;
    await updatePresentationState(currentSession.id, {
      ...presentationState,
      showQr: !presentationState.showQr,
    });
  };

  const handleChangeProjectorFont = async (delta) => {
    if (!currentSession) return;
    const currentScale =
      typeof presentationState.fontScale === 'number' ? presentationState.fontScale : 1;
    const nextScale = Math.max(0, Math.min(3, currentScale + delta));
    await updatePresentationState(currentSession.id, {
      ...presentationState,
      fontScale: nextScale,
    });
  };

  const handleStopProjecting = async () => {
    if (!currentSession) return;
    await updatePresentationState(currentSession.id, {
      ...presentationState,
      active: false,
      showQr: false,
      submissionIds: [],
    });
  };

  // Màn hình đăng nhập Giảng viên / Admin
  if (!currentUser) {
    return (
      <div className="max-w-sm mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">
            Đăng nhập Giảng viên / Admin
          </h2>
          <p className="text-sm text-slate-500 mb-5">
            Nhập tài khoản Giảng viên do Admin cấp, hoặc dùng tài khoản <code>admin</code> với mã PIN quản trị.
          </p>
          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên đăng nhập
              </label>
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="admin hoặc mã giảng viên (VD: gv01)"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu / Mã PIN
              </label>
              <input
                type="password"
                value={loginSecret}
                onChange={(e) => setLoginSecret(e.target.value)}
                placeholder="Nhập mật khẩu hoặc mã PIN..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                autoFocus
                required
              />
            </div>
            {loginError && <p className="text-xs text-rose-600 font-medium">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold rounded-xl transition cursor-pointer"
            >
              {loggingIn ? 'Đang kiểm tra...' : 'Đăng nhập'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="no-print max-w-6xl mx-auto px-3 sm:px-6 py-5 space-y-5">
        {/* Thanh thông tin tài khoản đang đăng nhập */}
        <div className="bg-slate-900 text-white rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Shield className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              Đang đăng nhập: <strong>{currentUser.fullName}</strong>{' '}
              <span className="text-slate-400 font-mono text-xs">({currentUser.username})</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isAdmin ? 'bg-amber-500/20 text-amber-300' : 'bg-blue-500/20 text-blue-300'
              }`}
            >
              {isAdmin ? 'Quản trị viên' : 'Giảng viên'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={() => setShowTeacherManager(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5" />
                Quản lý Giảng viên
              </button>
            )}
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Đăng xuất
            </button>
          </div>
        </div>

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
                    {isAdmin && s.ownerName ? ` — (${s.ownerName})` : ''}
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

              {isAdmin && (
                <button
                  onClick={() => setShowSettingsModal(true)}
                  title="Cài đặt PIN & Firebase"
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                </button>
              )}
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
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={toggleSelectAll}
                  disabled={visibleSubmissions.length === 0}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl disabled:opacity-40 cursor-pointer"
                >
                  {allVisibleSelected ? (
                    <CheckSquare className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                  {activeFilterKey === 'ALL'
                    ? `Chọn tất cả (${visibleSubmissions.length})`
                    : `Chọn nhóm đang lọc (${visibleSubmissions.length})`}
                </button>
                {selectedIds.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                    Đang chọn {selectedIds.length} bài
                    <button
                      onClick={() => setSelectedIds([])}
                      title="Bỏ chọn tất cả"
                      className="hover:text-blue-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleOpenProjectorTab}
                  title="Mở tab Trình chiếu riêng để kéo sang màn hình máy chiếu"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  Mở tab Máy chiếu
                </button>

                <button
                  onClick={() => handleProjectItems(targetSubmissions)}
                  disabled={targetSubmissions.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
                >
                  <MonitorPlay className="w-4 h-4" />
                  {selectedIds.length > 1
                    ? `Chiếu so sánh (${selectedIds.length} bài)`
                    : selectedIds.length === 1
                    ? 'Chiếu bài đã chọn'
                    : `Chiếu tất cả (${visibleSubmissions.length})`}
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShowWordMenu((v) => !v)}
                    disabled={targetSubmissions.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 disabled:opacity-40 text-blue-700 text-sm font-medium rounded-xl border border-blue-200 transition cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" />
                    Xuất Word
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {showWordMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowWordMenu(false)}
                      />
                      <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-20">
                        <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          Chọn cách sắp xếp file Word
                        </div>
                        <button
                          onClick={() => handleExportWord('group')}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                        >
                          <div className="font-medium">Theo Tên nhóm</div>
                          <div className="text-xs text-slate-400">
                            Dồn các nhóm cùng tên về liền nhau
                          </div>
                        </button>
                        <button
                          onClick={() => handleExportWord('time_asc')}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                        >
                          <div className="font-medium">Theo thứ tự gửi (Sớm → Muộn)</div>
                          <div className="text-xs text-slate-400">
                            Giữ nguyên thứ tự nộp bài
                          </div>
                        </button>
                        <button
                          onClick={() => handleExportWord('time_desc')}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                        >
                          <div className="font-medium">Mới nhất lên đầu</div>
                          <div className="text-xs text-slate-400">
                            Bài cập nhật gần nhất xếp trước
                          </div>
                        </button>
                      </div>
                    </>
                  )}
                </div>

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

            {/* Bộ lọc theo Tên nhóm & Sắp xếp */}
            {enrichedSubmissions.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
                    <Filter className="w-3.5 h-3.5" /> Lọc nhóm:
                  </span>
                  <button
                    onClick={() => setGroupFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                      activeFilterKey === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Tất cả ({enrichedSubmissions.length})
                  </button>
                  {groupFilterOptions.map((g) => (
                    <button
                      key={g.key}
                      onClick={() => setGroupFilter(g.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                        activeFilterKey === g.key
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {g.label} ({g.count})
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="time_desc">Sắp xếp: Mới nhất</option>
                    <option value="time_asc">Sắp xếp: Gửi sớm → muộn</option>
                    <option value="group">Sắp xếp: Theo Tên nhóm</option>
                  </select>
                </div>
              </div>
            )}
            {/* Thanh điều khiển từ xa cho tab Máy chiếu */}
            {(projectorTabOpened || presentationState.active || presentationState.showQr) && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Điều khiển Máy chiếu:{' '}
                    {presentationState.showQr
                      ? 'Đang chiếu mã QR tham gia'
                      : presentationState.active
                      ? `Đang chiếu ${presentationState.submissionIds?.length || 0} nhóm`
                      : 'Màn hình chờ'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={handleToggleProjectorQr}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                      presentationState.showQr
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {presentationState.showQr ? 'Tắt QR' : 'Chiếu QR'}
                  </button>
                  <button
                    onClick={() => handleChangeProjectorFont(-1)}
                    disabled={(presentationState.fontScale ?? 1) <= 0}
                    title="Thu nhỏ chữ bên máy chiếu"
                    className="p-1.5 bg-white text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleChangeProjectorFont(1)}
                    disabled={(presentationState.fontScale ?? 1) >= 3}
                    title="Phóng to chữ bên máy chiếu"
                    className="p-1.5 bg-white text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  {(presentationState.active || presentationState.showQr) && (
                    <button
                      onClick={handleStopProjecting}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      <MonitorOff className="w-3.5 h-3.5" />
                      Về màn hình chờ
                    </button>
                  )}
                </div>
              </div>
            )}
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
            {visibleSubmissions.map((item) => {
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
                        onClick={() => handleProjectItems([item])}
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
            {/* Thanh điều khiển từ xa cho tab Máy chiếu */}
            {(projectorTabOpened || presentationState.active || presentationState.showQr) && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Điều khiển Máy chiếu:{' '}
                    {presentationState.showQr
                      ? 'Đang chiếu mã QR tham gia'
                      : presentationState.active
                      ? `Đang chiếu ${presentationState.submissionIds?.length || 0} nhóm`
                      : 'Màn hình chờ'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={handleToggleProjectorQr}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                      presentationState.showQr
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {presentationState.showQr ? 'Tắt QR' : 'Chiếu QR'}
                  </button>
                  <button
                    onClick={() => handleChangeProjectorFont(-1)}
                    disabled={(presentationState.fontScale ?? 1) <= 0}
                    title="Thu nhỏ chữ bên máy chiếu"
                    className="p-1.5 bg-white text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleChangeProjectorFont(1)}
                    disabled={(presentationState.fontScale ?? 1) >= 3}
                    title="Phóng to chữ bên máy chiếu"
                    className="p-1.5 bg-white text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  {(presentationState.active || presentationState.showQr) && (
                    <button
                      onClick={handleStopProjecting}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      <MonitorOff className="w-3.5 h-3.5" />
                      Về màn hình chờ
                    </button>
                  )}
                </div>
              </div>
            )}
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
            const saved = await createOrUpdateSession({
              ...data,
              ownerId: data.ownerId || currentUser.username,
              ownerName: data.ownerName || currentUser.fullName,
            });
            setSelectedSessionId(saved.id);
          }}
          onClose={() => setSessionModalData(null)}
        />
      )}

      {/* Modal quản trị tài khoản Giảng viên (chỉ Admin) */}
      {showTeacherManager && isAdmin && (
        <TeacherManagerModal onClose={() => setShowTeacherManager(false)} />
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
