import React, { useEffect, useState, useRef } from 'react';
import {
  CheckCircle2,
  Send,
  Save,
  Lock,
  AlertCircle,
  Users,
  HelpCircle,
  FileText,
  ListPlus,
  LogOut,
  Loader2,
} from 'lucide-react';
import {
  getClientId,
  subscribeSession,
  submitGroupWork,
} from '../services/storageService';
import { formatTime } from '../utils/exportUtils';

const DRAFT_PREFIX = 'tln_draft_';

export default function StudentView({ initialSessionId, onChangeSession }) {
  const [sessionCodeInput, setSessionCodeInput] = useState(initialSessionId || '');
  const [activeSessionId, setActiveSessionId] = useState(initialSessionId || '');
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(Boolean(initialSessionId));
  const [sessionError, setSessionError] = useState('');

  const clientId = useRef(getClientId()).current;

  // Form states
  const [groupName, setGroupName] = useState('');
  const [isCustomGroup, setIsCustomGroup] = useState(false);

  const [taskPrompt, setTaskPrompt] = useState('');
  const [isCustomTask, setIsCustomTask] = useState(false);

  const [content, setContent] = useState('');

  // Auto-save & submit states
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [submittedAt, setSubmittedAt] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState(null);
  const textareaRef = useRef(null);

  // Đồng bộ khi chuyển từ tab Giảng viên sang tab Nhóm làm bài
  useEffect(() => {
    const nextId = initialSessionId || '';
    if (nextId !== activeSessionId) {
      setActiveSessionId(nextId);
      setSessionCodeInput(nextId);
    }
  }, [initialSessionId]);

  // Tải nháp từ localStorage khi vào phiên
  useEffect(() => {
    if (!activeSessionId) return;
    const key = `${DRAFT_PREFIX}${activeSessionId}_${clientId}`;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const draft = JSON.parse(raw);
        setGroupName(draft.groupName || '');
        setIsCustomGroup(Boolean(draft.isCustomGroup));
        setTaskPrompt(draft.taskPrompt || '');
        setIsCustomTask(Boolean(draft.isCustomTask));
        setContent(draft.content || '');
        setDraftSavedAt(draft.draftSavedAt || null);
        setSubmittedAt(draft.submittedAt || null);
      } else {
        setGroupName('');
        setIsCustomGroup(false);
        setTaskPrompt('');
        setIsCustomTask(false);
        setContent('');
        setDraftSavedAt(null);
        setSubmittedAt(null);
      }
    } catch {
      // ignore
    }
  }, [activeSessionId, clientId]);

  // Lắng nghe thông tin phiên từ Firestore / Local
  useEffect(() => {
    if (!activeSessionId) {
      setSession(null);
      setLoadingSession(false);
      return;
    }
    setLoadingSession(true);
    setSessionError('');
    const unsub = subscribeSession(activeSessionId, (data, err) => {
      setLoadingSession(false);
      if (err) {
        setSessionError('Không thể kết nối dữ liệu phiên. Vui lòng kiểm tra mạng.');
        return;
      }
      setSession(data);
    });
    return unsub;
  }, [activeSessionId]);

  // Auto-save vào localStorage (debounce 400ms)
  useEffect(() => {
    if (!activeSessionId) return;
    const timer = setTimeout(() => {
      const now = Date.now();
      const key = `${DRAFT_PREFIX}${activeSessionId}_${clientId}`;
      const payload = {
        groupName,
        isCustomGroup,
        taskPrompt,
        isCustomTask,
        content,
        draftSavedAt: now,
        submittedAt,
      };
      try {
        localStorage.setItem(key, JSON.stringify(payload));
        setDraftSavedAt(now);
      } catch {
        // ignore quota errors
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [activeSessionId, clientId, groupName, isCustomGroup, taskPrompt, isCustomTask, content, submittedAt]);

  // Tự động co giãn chiều cao ô nhập nội dung thảo luận
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.max(180, textareaRef.current.scrollHeight) + 'px';
    }
  }, [content]);

  const handleJoinSession = (e) => {
    e.preventDefault();
    const code = sessionCodeInput.trim().toUpperCase();
    if (!code) return;
    setActiveSessionId(code);
    onChangeSession?.(code);
  };

  const handleLeaveSession = () => {
    setActiveSessionId('');
    setSessionCodeInput('');
    onChangeSession?.('');
  };

  const handleInsertBullet = () => {
    const prefix = content && !content.endsWith('\n') ? '\n• ' : '• ';
    setContent((prev) => prev + prefix);
    textareaRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (session?.isLocked) {
      setSubmitMessage({ type: 'error', text: 'Giảng viên đã khóa nộp bài cho phiên này.' });
      return;
    }
    if (!groupName.trim()) {
      setSubmitMessage({ type: 'error', text: 'Vui lòng chọn hoặc nhập Tên nhóm trước khi gửi.' });
      return;
    }
    if (!content.trim()) {
      setSubmitMessage({ type: 'error', text: 'Vui lòng nhập Nội dung thảo luận trước khi gửi.' });
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage(null);
    try {
      const result = await submitGroupWork(activeSessionId, clientId, {
        groupName,
        taskPrompt,
        content,
        status: 'submitted',
        submittedAt: submittedAt || Date.now(),
      });
      setSubmittedAt(result.updatedAt);
      setSubmitMessage({
        type: 'success',
        text: `Đã gửi nộp bài thành công lúc ${formatTime(result.updatedAt)}!`,
      });
    } catch (err) {
      console.error(err);
      setSubmitMessage({
        type: 'error',
        text: 'Gửi bài thất bại. Dữ liệu của bạn vẫn được lưu nháp an toàn trên máy, hãy thử gửi lại.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Màn hình nhập mã phòng nếu chưa chọn phiên
  if (!activeSessionId) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Tham gia thảo luận nhóm</h2>
          <p className="text-sm text-slate-500 mb-6">
            Nhập mã phiên thảo luận do giảng viên cung cấp (hoặc quét mã QR trên màn hình máy chiếu).
          </p>
          <form onSubmit={handleJoinSession} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Mã phiên / Mã phòng
              </label>
              <input
                type="text"
                value={sessionCodeInput}
                onChange={(e) => setSessionCodeInput(e.target.value.toUpperCase())}
                placeholder="Ví dụ: LOP01"
                className="w-full px-4 py-3 text-lg font-semibold tracking-wider uppercase rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={!sessionCodeInput.trim()}
              className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-xl transition cursor-pointer"
            >
              Vào làm bài
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loadingSession) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm">Đang tải thông tin phiên thảo luận...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl shadow-sm border border-amber-200 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900 mb-1">
            Không tìm thấy phiên "{activeSessionId}"
          </h3>
          <p className="text-sm text-slate-500 mb-5">
            {sessionError || 'Vui lòng kiểm tra lại mã phiên hoặc liên hệ giảng viên.'}
          </p>
          <button
            onClick={handleLeaveSession}
            className="px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 cursor-pointer"
          >
            Nhập mã phiên khác
          </button>
        </div>
      </div>
    );
  }

  const presetGroups = session.presetGroups || [];
  const hasPresetGroups = presetGroups.length > 0;
  const allowCustomGroup = session.allowCustomGroup !== false;

  const presetTasks = session.presetTasks || [];
  const hasPresetTasks = presetTasks.length > 0;
  const allowCustomTask = session.allowCustomTask !== false;

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 pb-24">
      {/* Thông tin phiên */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 mb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                Phòng: {session.id}
              </span>
              {session.isLocked ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  <Lock className="w-3 h-3" /> Đã khóa nộp bài
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Đang mở
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">{session.title}</h1>
          </div>
          <button
            type="button"
            onClick={handleLeaveSession}
            title="Đổi phòng"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer shrink-0"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* Trạng thái Auto-save & Nộp bài */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Save className="w-3.5 h-3.5 text-emerald-600" />
            {draftSavedAt ? (
              <span>Tự động lưu nháp lúc {formatTime(draftSavedAt)}</span>
            ) : (
              <span>Chế độ tự động lưu đang bật</span>
            )}
          </div>
          {submittedAt && (
            <div className="flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đã nộp lúc {formatTime(submittedAt)}</span>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 1. Tên nhóm */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-3">
            <Users className="w-4 h-4 text-blue-600" />
            1. Tên nhóm <span className="text-rose-500">*</span>
          </label>

          {hasPresetGroups && (
            <div className="flex flex-wrap gap-2 mb-3">
              {presetGroups.map((g) => {
                const selected = !isCustomGroup && groupName === g;
                return (
                  <button
                    key={g}
                    type="button"
                    disabled={session.isLocked}
                    onClick={() => {
                      setIsCustomGroup(false);
                      setGroupName(g);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition cursor-pointer ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}

              {allowCustomGroup && (
                <button
                  type="button"
                  disabled={session.isLocked}
                  onClick={() => {
                    setIsCustomGroup(true);
                    if (presetGroups.includes(groupName)) {
                      setGroupName('');
                    }
                  }}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition cursor-pointer ${
                    isCustomGroup
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-600 border-dashed border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  + Tự nhập tên khác
                </button>
              )}
            </div>
          )}

          {(!hasPresetGroups || isCustomGroup) && (
            <input
              type="text"
              value={groupName}
              disabled={session.isLocked}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Nhập tên nhóm (VD: Nhóm 1 - Tiên Phong)"
              className="w-full px-3.5 py-2.5 text-base rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:bg-slate-100"
            />
          )}
        </div>

        {/* 2. Nội dung / Yêu cầu / Câu hỏi cần thảo luận */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-3">
            <HelpCircle className="w-4 h-4 text-blue-600" />
            2. Nội dung / Yêu cầu / Câu hỏi thảo luận
          </label>

          {hasPresetTasks && (
            <div className="space-y-2 mb-3">
              {presetTasks.map((task, idx) => {
                const selected = !isCustomTask && taskPrompt === task;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={session.isLocked}
                    onClick={() => {
                      setIsCustomTask(false);
                      setTaskPrompt(task);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm border transition cursor-pointer ${
                      selected
                        ? 'bg-blue-50 text-blue-900 border-blue-500 ring-1 ring-blue-500 font-medium'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {task}
                  </button>
                );
              })}

              {allowCustomTask && (
                <button
                  type="button"
                  disabled={session.isLocked}
                  onClick={() => {
                    setIsCustomTask(true);
                    if (presetTasks.includes(taskPrompt)) {
                      setTaskPrompt('');
                    }
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm border transition cursor-pointer ${
                    isCustomTask
                      ? 'bg-blue-50 text-blue-900 border-blue-500 ring-1 ring-blue-500 font-medium'
                      : 'bg-white text-slate-600 border-dashed border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  + Tự nhập câu hỏi / nhiệm vụ khác
                </button>
              )}
            </div>
          )}

          {(!hasPresetTasks || isCustomTask) && (
            <textarea
              rows={2}
              value={taskPrompt}
              disabled={session.isLocked}
              onChange={(e) => setTaskPrompt(e.target.value)}
              placeholder="Nhập câu hỏi hoặc yêu cầu thảo luận của nhóm..."
              className="w-full px-3.5 py-2.5 text-base rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-y disabled:bg-slate-100"
            />
          )}
        </div>

        {/* 3. Nội dung / Kết quả thảo luận nhóm */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <FileText className="w-4 h-4 text-blue-600" />
              3. Kết quả thảo luận nhóm <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              disabled={session.isLocked}
              onClick={handleInsertBullet}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer disabled:opacity-50"
            >
              <ListPlus className="w-3.5 h-3.5" />
              Thêm gạch đầu dòng
            </button>
          </div>

          <textarea
            ref={textareaRef}
            value={content}
            disabled={session.isLocked}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Gõ nội dung thảo luận của nhóm tại đây... (Hệ thống tự động lưu liên tục)"
            className="w-full min-h-[180px] px-3.5 py-3 text-base leading-relaxed rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none disabled:bg-slate-100"
          />
          <div className="mt-1.5 text-right text-xs text-slate-400">
            {content.length} ký tự
          </div>
        </div>

        {submitMessage && (
          <div
            className={`p-3.5 rounded-xl text-sm font-medium flex items-start gap-2.5 ${
              submitMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {submitMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{submitMessage.text}</span>
          </div>
        )}

        {/* Thanh nút gửi cố định ở đáy trên mobile */}
        <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-slate-200 p-3 sm:static sm:bg-transparent sm:border-0 sm:p-0 z-20">
          <div className="max-w-2xl mx-auto">
            <button
              type="submit"
              disabled={isSubmitting || session.isLocked}
              className="w-full py-3.5 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 text-base transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang gửi bài...
                </>
              ) : submittedAt ? (
                <>
                  <Send className="w-5 h-5" />
                  Cập nhật bài đã nộp
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Gửi nộp bài
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
