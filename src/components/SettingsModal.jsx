import React, { useState } from 'react';
import { X, KeyRound, Database, Check } from 'lucide-react';
import {
  getAdminPin,
  setAdminPin,
} from '../services/storageService';
import {
  getActiveFirebaseConfig,
  isEnvFirebaseConfigured,
  saveFirebaseConfigToLocal,
  clearFirebaseConfigLocal,
} from '../services/firebase';

export default function SettingsModal({ onClose, onConfigChanged }) {
  const envConfigured = isEnvFirebaseConfigured();
  const currentConfig = getActiveFirebaseConfig();

  const [pin, setPin] = useState(getAdminPin());
  const [apiKey, setApiKey] = useState(currentConfig?.apiKey || '');
  const [projectId, setProjectId] = useState(currentConfig?.projectId || '');
  const [authDomain, setAuthDomain] = useState(currentConfig?.authDomain || '');
  const [appId, setAppId] = useState(currentConfig?.appId || '');
  const [savedNotice, setSavedNotice] = useState('');

  const handleSavePin = (e) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setAdminPin(pin);
    setSavedNotice('Đã lưu mã PIN mới!');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleSaveFirebase = async (e) => {
    e.preventDefault();
    if (!apiKey.trim() || !projectId.trim()) return;
    await saveFirebaseConfigToLocal({
      apiKey: apiKey.trim(),
      projectId: projectId.trim(),
      authDomain: authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
      appId: appId.trim(),
    });
    setSavedNotice('Đã lưu cấu hình Firebase! Đang tải lại kết nối...');
    onConfigChanged?.();
  };

  const handleResetFirebase = async () => {
    await clearFirebaseConfigLocal();
    setApiKey('');
    setProjectId('');
    setAuthDomain('');
    setAppId('');
    setSavedNotice('Đã xóa cấu hình Firebase cục bộ.');
    onConfigChanged?.();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Cài đặt hệ thống</h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              {savedNotice}
            </div>
          )}

          {/* Đổi mã PIN Admin */}
          <form onSubmit={handleSavePin} className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <KeyRound className="w-4 h-4 text-blue-600" />
              Mã PIN truy cập Admin (trên trình duyệt này)
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Nhập mã PIN (VD: 1234)"
                className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-xl cursor-pointer"
              >
                Lưu PIN
              </button>
            </div>
          </form>

          {/* Cấu hình Firebase */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-2">
              <Database className="w-4 h-4 text-blue-600" />
              Kết nối Firebase Firestore (Đồng bộ Online nhiều điện thoại)
            </div>

            {envConfigured ? (
              <p className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                Ứng dụng đang sử dụng cấu hình Firebase từ biến môi trường (<code>.env</code> / GitHub Secrets).
              </p>
            ) : (
              <form onSubmit={handleSaveFirebase} className="space-y-3">
                <p className="text-xs text-slate-500">
                  Nếu chưa cấu hình qua file <code>.env</code>, bạn có thể dán thông số Web App của Firebase vào đây để test nhanh trên máy này.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="apiKey *"
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <input
                    type="text"
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    placeholder="projectId *"
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <input
                    type="text"
                    value={authDomain}
                    onChange={(e) => setAuthDomain(e.target.value)}
                    placeholder="authDomain (tùy chọn)"
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    placeholder="appId (tùy chọn)"
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Kết nối Firebase
                  </button>
                  {currentConfig && (
                    <button
                      type="button"
                      onClick={handleResetFirebase}
                      className="px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                    >
                      Ngắt kết nối (về Demo)
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
