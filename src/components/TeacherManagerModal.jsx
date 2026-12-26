import React, { useEffect, useState } from 'react';
import {
  X,
  UserPlus,
  Trash2,
  Lock,
  Unlock,
  Pencil,
  Copy,
  Check,
  AlertTriangle,
  Users,
} from 'lucide-react';
import {
  subscribeTeachers,
  createOrUpdateTeacher,
  deleteTeacher,
} from '../services/storageService';

export default function TeacherManagerModal({ onClose }) {
  const [teachers, setTeachers] = useState([]);
  const [dbError, setDbError] = useState('');

  const [editingUsername, setEditingUsername] = useState(null);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copiedUser, setCopiedUser] = useState('');

  useEffect(() => {
    const unsub = subscribeTeachers((list, err) => {
      if (err) {
        setDbError(
          'Không thể đọc danh sách giảng viên từ Firestore. Hãy kiểm tra Firestore Rules đã cho phép collection "teachers" chưa.'
        );
        return;
      }
      setDbError('');
      setTeachers(list);
    });
    return unsub;
  }, []);

  const resetForm = () => {
    setEditingUsername(null);
    setUsername('');
    setFullName('');
    setPassword('');
    setFormError('');
  };

  const handleEdit = (t) => {
    setEditingUsername(t.username);
    setUsername(t.username);
    setFullName(t.fullName || '');
    setPassword(t.password || '');
    setFormError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!username.trim() || !password.trim()) {
      setFormError('Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu.');
      return;
    }
    setSaving(true);
    try {
      const existing = teachers.find((t) => t.username === username.trim().toLowerCase());
      await createOrUpdateTeacher({
        username,
        fullName,
        password,
        active: existing ? existing.active : true,
        createdAt: existing?.createdAt,
      });
      resetForm();
    } catch (err) {
      setFormError(err.message || 'Không thể lưu tài khoản giảng viên.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (t) => {
    await createOrUpdateTeacher({
      ...t,
      active: t.active === false,
    });
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Xóa tài khoản giảng viên "${t.fullName}" (${t.username})?`)) return;
    await deleteTeacher(t.username);
    if (editingUsername === t.username) resetForm();
  };

  const handleCopyInfo = async (t) => {
    const text = `Link: ${window.location.origin}${window.location.pathname}?mode=admin\nTài khoản: ${t.username}\nMật khẩu: ${t.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUser(t.username);
      setTimeout(() => setCopiedUser(''), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">
              Quản trị tài khoản Giảng viên
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {dbError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{dbError}</span>
            </div>
          )}

          {/* Form thêm / sửa giảng viên */}
          <form
            onSubmit={handleSave}
            className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-blue-600" />
                {editingUsername
                  ? `Cập nhật giảng viên: ${editingUsername}`
                  : 'Cấp tài khoản Giảng viên mới'}
              </span>
              {editingUsername && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={username}
                disabled={Boolean(editingUsername)}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))
                }
                placeholder="Tên đăng nhập (VD: gv01) *"
                className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                required
              />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Họ và tên giảng viên"
                className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu / PIN *"
                className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? 'Đang lưu...'
                  : editingUsername
                  ? 'Lưu thay đổi'
                  : 'Tạo tài khoản'}
              </button>
            </div>
          </form>

          {/* Danh sách giảng viên */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Danh sách Giảng viên đã cấp ({teachers.length})
            </h4>
            {teachers.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Chưa có tài khoản giảng viên nào. Hãy tạo tài khoản ở biểu mẫu phía trên.
              </p>
            ) : (
              <div className="space-y-2">
                {teachers.map((t) => {
                  const isActive = t.active !== false;
                  return (
                    <div
                      key={t.username}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">
                            {t.fullName || t.username}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 text-slate-700">
                            {t.username}
                          </span>
                          {!isActive && (
                            <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-rose-50 text-rose-700 border border-rose-200">
                              Đang khóa
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Mật khẩu: <span className="font-mono text-slate-600">{t.password}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyInfo(t)}
                          title="Chép thông tin đăng nhập gửi giảng viên"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer"
                        >
                          {copiedUser === t.username ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedUser === t.username ? 'Đã chép' : 'Chép'}
                        </button>
                        <button
                          onClick={() => handleEdit(t)}
                          title="Sửa thông tin / đổi mật khẩu"
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(t)}
                          title={isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            isActive
                              ? 'text-emerald-600 hover:bg-emerald-50'
                              : 'text-amber-600 hover:bg-amber-50'
                          }`}
                        >
                          {isActive ? (
                            <Unlock className="w-4 h-4" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(t)}
                          title="Xóa tài khoản"
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
