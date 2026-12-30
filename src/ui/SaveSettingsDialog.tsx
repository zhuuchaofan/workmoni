import React, { useEffect, useRef, useState } from 'react';
import { PixelIcon } from '../art/icons';
import { clearAllData, exportSaveJson, getSlotSummaries, importSaveJson, loadSlot, saveSlot } from '../core/storage';
import type { GameSettings, GameState } from '../core/types';

interface SaveSettingsDialogProps {
  open: boolean;
  currentState: GameState | null;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onLoadState: (state: GameState) => void;
  onDataCleared: () => void;
  onReturnToMenu?: () => void;
  onClose: () => void;
}

export const SaveSettingsDialog: React.FC<SaveSettingsDialogProps> = ({
  open,
  currentState,
  settings,
  onUpdateSettings,
  onLoadState,
  onDataCleared,
  onReturnToMenu,
  onClose,
}) => {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [slots, setSlots] = useState(getSlotSummaries());
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setSlots(getSlotSummaries());
      setNotice(null);
      setConfirmClear(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    if (ref.current) ref.current.returnValue = '';
    onClose();
  };

  const handleExport = () => {
    if (!currentState) {
      setNotice('当前没有进行中的存档可导出。');
      return;
    }
    const json = exportSaveJson(currentState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workmoni-save-${currentState.profile.name}-${currentState.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('已导出存档 JSON 文件。');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importSaveJson(String(reader.result ?? ''));
      if (res.ok) {
        onLoadState(res.state);
        setNotice('存档导入成功，已恢复进度。');
        handleClose();
      } else {
        setNotice(res.error);
      }
    };
    reader.readAsText(file);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="settings-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >
      <div className="dlg-header">
        <h1 id="settings-dialog-title" className="dlg-title">
          <PixelIcon name="settings" size={16} />
          设置与存档管理
        </h1>
        <button type="button" className="icon-btn btn-ghost" aria-label="关闭设置" onClick={handleClose}>
          <PixelIcon name="close" size={16} />
        </button>
      </div>

      <div className="dlg-body" style={{ maxHeight: '78dvh', overflowY: 'auto' }}>
        {notice && <div className="notice-bar sage">{notice}</div>}

        <div className="list-card">
          <strong style={{ fontSize: 13 }}>声音与演出设置</strong>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span>音效开关（打字机 / 提示音 / 钢琴回响）</span>
            <input
              type="checkbox"
              checked={settings.sfxEnabled}
              onChange={(e) => onUpdateSettings({ ...settings, sfxEnabled: e.target.checked })}
            />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span>环境雨声开关</span>
            <input
              type="checkbox"
              checked={settings.rainEnabled}
              onChange={(e) => onUpdateSettings({ ...settings, rainEnabled: e.target.checked })}
            />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span>跳过已读剧情动画</span>
            <input
              type="checkbox"
              checked={settings.skipReadEnabled}
              onChange={(e) => onUpdateSettings({ ...settings, skipReadEnabled: e.target.checked })}
            />
          </label>
          <div className="form-row">
            <span className="small-muted">文字显示速度</span>
            <div className="chip-grid">
              {([['slow', '慢速'], ['normal', '正常'], ['fast', '快速'], ['instant', '瞬显']] as const).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  className={`chip-btn ${settings.textSpeed === v ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, textSpeed: v })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="list-card">
          <strong style={{ fontSize: 13 }}>手动存档槽位（3 槽）</strong>
          {[0, 1, 2].map((i) => {
            const idx = i as 0 | 1 | 2;
            const info = slots[idx];
            return (
              <div key={idx} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>槽位 {idx + 1}</div>
                  <div className="small-muted">
                    {info ? `${info.name} · ${info.age}岁 · ${info.tier} · ¥${info.cash.toLocaleString()}` : '空槽位'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  <button
                    type="button"
                    disabled={!currentState}
                    onClick={() => {
                      if (currentState && saveSlot(idx, currentState)) {
                        setSlots(getSlotSummaries());
                        setNotice(`已保存到槽位 ${idx + 1}。`);
                      }
                    }}
                  >
                    存档
                  </button>
                  <button
                    type="button"
                    disabled={!info}
                    onClick={() => {
                      const loaded = loadSlot(idx);
                      if (loaded) {
                        onLoadState(loaded);
                        handleClose();
                      }
                    }}
                  >
                    读档
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="list-card">
          <strong style={{ fontSize: 13 }}>换机迁移（导入 / 导出 JSON）</strong>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <PixelIcon name="download" size={14} /> 导出当前存档
            </button>
            <label style={{ display: 'inline-flex', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
              导入 JSON
              <input type="file" accept=".json,application/json" onChange={handleImportFile} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        {onReturnToMenu && (
          <button type="button" onClick={() => { handleClose(); onReturnToMenu(); }}>
            返回主菜单
          </button>
        )}

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
          {!confirmClear ? (
            <button type="button" className="btn-danger" style={{ width: '100%' }} onClick={() => setConfirmClear(true)}>
              清除全部存档与图鉴数据
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn-danger"
                style={{ flex: 1 }}
                onClick={() => {
                  clearAllData();
                  onDataCleared();
                  setSlots(getSlotSummaries());
                  setConfirmClear(false);
                  setNotice('全部本地数据已重置。');
                }}
              >
                确认清空
              </button>
              <button type="button" style={{ flex: 1 }} autoFocus onClick={() => setConfirmClear(false)}>
                取消
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};
