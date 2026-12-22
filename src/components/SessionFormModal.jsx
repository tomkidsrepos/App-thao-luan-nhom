import React, { useState } from 'react';
import { X } from 'lucide-react';
import { generateSessionCode } from '../services/storageService';

export default function SessionFormModal({ initialSession, onSave, onClose }) {
  const isEdit = Boolean(initialSession);
  const [id, setId] = useState(initialSession?.id || generateSessionCode());
  const [title, setTitle] = useState(initialSession?.title || '');
  const [groupsText, setGroupsText] = useState(
    (initialSession?.presetGroups || ['Nhóm 1', 'Nhóm 2', 'Nhóm 3', 'Nhóm 4']).join('\n')
  );
  const [allowCustomGroup, setAllowCustomGroup] = useState(
    initialSession ? initialSession.allowCustomGroup !== false : true
  );
  const [tasksText, setTasksText] = useState(
    (initialSession?.presetTasks || []).join('\n')
  );
  const [allowCustomTask, setAllowCustomTask] = useState(
    initialSession ? initialSession.allowCustomTask !== false : true
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!id.trim()) return;
    setSaving(true);
    try {
      const presetGroups = groupsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const presetTasks = tasksText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave({
        ...initialSession,
        id: id.trim().toUpperCase(),
        title: title.trim() || `Phiên thảo luận ${id.trim().toUpperCase()}`,
        presetGroups,
        allowCustomGroup,
        presetTasks,
        allowCustomTask,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            {isEdit ? 'Cấu hình phiên thảo luận' : 'Tạo phiên thảo luận mới'}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mã phòng *
              </label>
              <input
                type="text"
                value={id}
                disabled={isEdit}
                onChange={(e) => setId(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                className="w-full px-3 py-2 text-sm font-bold uppercase rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-100"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên buổi / Chủ đề thảo luận *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Thảo luận Kỹ năng giao tiếp"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Danh sách Tên nhóm cài sẵn (mỗi dòng 1 nhóm - để trống nếu muốn học viên tự gõ hoàn toàn)
            </label>
            <textarea
              rows={4}
              value={groupsText}
              onChange={(e) => setGroupsText(e.target.value)}
              placeholder={'Nhóm 1\nNhóm 2\nNhóm 3\nNhóm 4'}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={allowCustomGroup}
                onChange={(e) => setAllowCustomGroup(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Cho phép học viên tự nhập tên nhóm khác nếu muốn
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Danh sách Câu hỏi / Nhiệm vụ cài sẵn (mỗi dòng 1 nhiệm vụ - để trống nếu học viên tự gõ)
            </label>
            <textarea
              rows={3}
              value={tasksText}
              onChange={(e) => setTasksText(e.target.value)}
              placeholder={'Nhiệm vụ 1: ...\nNhiệm vụ 2: ...'}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={allowCustomTask}
                onChange={(e) => setAllowCustomTask(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Cho phép học viên tự nhập câu hỏi / nhiệm vụ khác
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo phiên'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
