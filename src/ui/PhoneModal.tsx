import React, { useEffect, useRef, useState } from 'react';
import { PixelIcon, type PixelIconName } from '../art/icons';
import { adjustInvestments, applyToJobOffer, markAllChatsRead, replyToPrivateChat, requestPromotionFromPhone, resignNaked, startStartupFromPhone, toggleLikeMoment } from '../core/engine';
import { getNetWorth } from '../core/economy';
import { getTierLabel } from '../core/tiers';
import { GAME_DATASET } from '../data/schema';
import type { GameState, MetaState, VisibleStatKey } from '../core/types';
import { PixelPortrait } from './PixelPortrait';

type PhoneAppId =
  | 'home'
  | 'work_chat'
  | 'private_chat'
  | 'bank'
  | 'payslips'
  | 'jobs'
  | 'contacts'
  | 'moments'
  | 'calendar'
  | 'evidence'
  | 'profile';

const APPS: { id: Exclude<PhoneAppId, 'home'>; label: string; icon: PixelIconName }[] = [
  { id: 'work_chat', label: '工作群', icon: 'group' },
  { id: 'private_chat', label: '私人聊天', icon: 'chat' },
  { id: 'bank', label: '银行账户', icon: 'bank' },
  { id: 'payslips', label: '工资条', icon: 'payslip' },
  { id: 'jobs', label: '招聘软件', icon: 'jobs' },
  { id: 'contacts', label: '通讯录', icon: 'contacts' },
  { id: 'moments', label: '朋友圈', icon: 'moments' },
  { id: 'calendar', label: '日历', icon: 'calendar' },
  { id: 'evidence', label: '证据袋', icon: 'evidence' },
  { id: 'profile', label: '个人档案', icon: 'profile' },
];

const STAT_LABELS: { key: VisibleStatKey; label: string }[] = [
  { key: 'competence', label: '专业能力' },
  { key: 'communication', label: '沟通能力' },
  { key: 'management', label: '管理能力' },
  { key: 'network', label: '职场人脉' },
  { key: 'bossApproval', label: '领导认可' },
  { key: 'peerRep', label: '同事口碑' },
  { key: 'health', label: '身体健康' },
  { key: 'sanity', label: '精神状态' },
  { key: 'family', label: '家庭关系' },
  { key: 'happiness', label: '幸福感' },
];

interface PhoneModalProps {
  open: boolean;
  state: GameState;
  meta: MetaState;
  onUpdateState: (next: GameState) => void;
  onClose: () => void;
}

export const PhoneModal: React.FC<PhoneModalProps> = ({
  open,
  state,
  meta,
  onUpdateState,
  onClose,
}) => {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [app, setApp] = useState<PhoneAppId>('home');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [investAmt, setInvestAmt] = useState<number>(10000);
  const [startupName, setStartupName] = useState<string>('');
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setFeedback(null);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const unreadWork = state.chats.filter((c) => c.channel === 'work_group' && c.unread).length;
  const unreadPriv = state.chats.filter((c) => c.channel === 'private' && c.unread).length;

  const openApp = (id: PhoneAppId) => {
    setApp(id);
    setFeedback(null);
    if (id === 'work_chat' && unreadWork > 0) {
      onUpdateState(markAllChatsRead(state, 'work_group'));
    }
    if (id === 'private_chat' && unreadPriv > 0) {
      onUpdateState(markAllChatsRead(state, 'private'));
    }
  };

  const handleClose = () => {
    if (ref.current) ref.current.returnValue = '';
    onClose();
  };

  const netWorth = getNetWorth(state.economy);

  const renderNetWorthChart = () => {
    const hist = state.economy.netWorthHistory;
    if (hist.length < 2) {
      return <p className="small-muted">净资产走势数据积累中（完成更多回合后显示折线图）。</p>;
    }
    const vals = hist.map((p) => p.netWorth);
    const min = Math.min(...vals, 0);
    const max = Math.max(...vals, 10000);
    const span = Math.max(1, max - min);
    const pts = hist
      .map((p, i) => {
        const x = (i / (hist.length - 1)) * 280 + 10;
        const y = 78 - ((p.netWorth - min) / span) * 64;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return (
      <svg viewBox="0 0 300 90" style={{ width: '100%', height: 90, background: '#141311', border: '1px solid var(--border-subtle)' }} role="img" aria-label="净资产走势折线图">
        <polyline fill="none" stroke="#c88a3d" strokeWidth="2" points={pts} />
        <text x="8" y="14" fill="#9e9689" fontSize="9">最高 ¥{Math.round(max / 10000)}万</text>
        <text x="8" y="86" fill="#9e9689" fontSize="9">最低 ¥{Math.round(min / 10000)}万</text>
      </svg>
    );
  };

  const currentTitle = app === 'home' ? '工作手机' : APPS.find((a) => a.id === app)?.label ?? '手机';

  return (
    <dialog
      ref={ref}
      aria-labelledby="phone-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >
      <div className="dlg-header">
        <h1 id="phone-dialog-title" className="dlg-title">
          {app !== 'home' && (
            <button type="button" className="btn-ghost" style={{ padding: '4px 8px', minBlockSize: 32, minInlineSize: 32 }} onClick={() => setApp('home')}>
              ←
            </button>
          )}
          <PixelIcon name="phone" size={16} />
          {currentTitle}
        </h1>
        <button type="button" className="icon-btn btn-ghost" aria-label="关闭手机" onClick={handleClose}>
          <PixelIcon name="close" size={16} />
        </button>
      </div>

      <div className="dlg-body" style={{ maxHeight: '76dvh', overflowY: 'auto' }}>
        {feedback && <div className="notice-bar sage">{feedback}</div>}

        {app === 'home' && (
          <div className="phone-grid">
            {APPS.map((a) => {
              const badge =
                a.id === 'work_chat'
                  ? unreadWork
                  : a.id === 'private_chat'
                    ? unreadPriv
                    : a.id === 'evidence'
                      ? state.evidence.length
                      : 0;
              return (
                <button key={a.id} type="button" className="phone-app-tile" onClick={() => openApp(a.id)}>
                  <PixelIcon name={a.icon} size={22} />
                  <span>{a.label}</span>
                  {badge > 0 && <span className="badge-dot">{badge}</span>}
                </button>
              );
            })}
          </div>
        )}

        {app === 'work_chat' && (
          <>
            {state.chats.filter((c) => c.channel === 'work_group').map((c) => (
              <div key={c.id} className="list-card">
                <div className="notif-head">
                  <strong style={{ color: 'var(--amber)' }}>{c.senderName}</strong>
                  <span className="mono-num">{c.year}.{c.month}</span>
                </div>
                <div>{c.text}</div>
              </div>
            ))}
          </>
        )}

        {app === 'private_chat' && (
          <>
            {state.chats.filter((c) => c.channel === 'private').map((c) => (
              <div key={c.id} className="list-card">
                <div className="notif-head">
                  <strong style={{ color: c.senderNpcId === 'player' ? 'var(--sage)' : 'var(--amber)' }}>{c.senderName}</strong>
                  <span className="mono-num">{c.year}.{c.month}</span>
                </div>
                <div>{c.text}</div>
                {c.replyOptions && c.replyOptions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                    {c.replyOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="chip-btn"
                        style={{ textAlign: 'left' }}
                        onClick={() => onUpdateState(replyToPrivateChat(state, c.id, opt.id))}
                      >
                        回复：{opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </>
        )}

        {app === 'bank' && (
          <>
            <div className="stats-2col">
              <div className="stat-cell">
                <div className="stat-cell-label">活期可用（尾号 {state.economy.bankCardLast4}）</div>
                <div className="stat-cell-val" style={{ color: 'var(--amber)' }}>¥{state.economy.cash.toLocaleString()}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">净资产估算</div>
                <div className="stat-cell-val">¥{netWorth.toLocaleString()}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">稳健理财</div>
                <div className="stat-cell-val" style={{ color: 'var(--sage)' }}>¥{state.economy.safeInvest.toLocaleString()}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">股票基金</div>
                <div className="stat-cell-val">¥{state.economy.stockInvest.toLocaleString()}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">房贷余额</div>
                <div className="stat-cell-val" style={{ color: state.economy.mortgageBalance > 0 ? 'var(--vermilion)' : 'var(--text-secondary)' }}>
                  ¥{state.economy.mortgageBalance.toLocaleString()}
                </div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">住房公积金累计</div>
                <div className="stat-cell-val">¥{state.economy.housingFundTotal.toLocaleString()}</div>
              </div>
            </div>
            {renderNetWorthChart()}
            <div className="list-card">
              <div className="small-muted">申购 / 赎回操作金额（元）</div>
              <div className="chip-grid">
                {[5000, 10000, 50000].map((v) => (
                  <button key={v} type="button" className={`chip-btn ${investAmt === v ? 'active' : ''}`} onClick={() => setInvestAmt(v)}>
                    ¥{v.toLocaleString()}
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 4 }}>
                <button type="button" onClick={() => { const r = adjustInvestments(state, 'safe', 'buy', investAmt); onUpdateState(r.state); setFeedback(r.message); }}>存稳健理财</button>
                <button type="button" onClick={() => { const r = adjustInvestments(state, 'safe', 'sell', investAmt); onUpdateState(r.state); setFeedback(r.message); }}>赎回理财</button>
                <button type="button" onClick={() => { const r = adjustInvestments(state, 'stock', 'buy', investAmt); onUpdateState(r.state); setFeedback(r.message); }}>买股票基金</button>
                <button type="button" onClick={() => { const r = adjustInvestments(state, 'stock', 'sell', investAmt); onUpdateState(r.state); setFeedback(r.message); }}>卖出基金</button>
              </div>
            </div>
            {state.economy.startup.active && (
              <div className="list-card">
                <strong>对公账户 · {state.economy.startup.companyName}</strong>
                <div className="small-muted mono-num">
                  账户现金：¥{state.economy.startup.companyCash.toLocaleString()} ｜ 月营收：¥{state.economy.startup.monthlyRevenue.toLocaleString()} ｜ 月烧钱：¥{state.economy.startup.monthlyBurn.toLocaleString()} ｜ 持股：{state.economy.startup.equityPct}%
                </div>
              </div>
            )}
          </>
        )}

        {app === 'payslips' && (
          <>
            {state.economy.payslips.length === 0 ? (
              <p className="small-muted">入职并完成第一个结算月后，工资条将自动归档在这里。</p>
            ) : (
              [...state.economy.payslips].reverse().slice(0, 24).map((ps) => (
                <div key={ps.id} className="list-card">
                  <div className="notif-head">
                    <strong>{ps.year}.{String(ps.month).padStart(2, '0')} · {ps.companyName}</strong>
                    <span className="mono-num" style={{ color: 'var(--sage)' }}>实发 ¥{ps.netPay.toLocaleString()}</span>
                  </div>
                  <div className="small-muted mono-num">
                    应发 ¥{ps.grossPay.toLocaleString()} · 税 ¥{ps.incomeTax.toLocaleString()} · 结余 {ps.netCashFlow >= 0 ? '+' : ''}¥{ps.netCashFlow.toLocaleString()}
                  </div>
                  <div className="small-muted">{ps.comment}</div>
                </div>
              ))
            )}
          </>
        )}

        {app === 'jobs' && (
          <>
            <div className="list-card">
              <strong>当前状态：{state.employed ? `${state.companyName} · ${state.tier} ${getTierLabel(state.tier)}` : '待业求职中'}</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                <button type="button" onClick={() => { const r = requestPromotionFromPhone(state, GAME_DATASET, 'management'); onUpdateState(r.state); setFeedback(r.message); }}>
                  申请管理线晋升
                </button>
                <button type="button" onClick={() => { const r = requestPromotionFromPhone(state, GAME_DATASET, 'expert'); onUpdateState(r.state); setFeedback(r.message); }}>
                  申请专家线晋升
                </button>
                <button type="button" className="btn-danger" onClick={() => { const r = resignNaked(state, GAME_DATASET); onUpdateState(r.state); setFeedback(r.message); }}>
                  交工牌裸辞
                </button>
              </div>
            </div>

            {!state.economy.startup.active && (
              <div className="list-card">
                <strong>启动自主创业（需现金 ≥ ¥80,000）</strong>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input className="text-input" placeholder="输入公司名称" value={startupName} onChange={(e) => setStartupName(e.target.value)} />
                  <button type="button" className="btn-primary" style={{ flexShrink: 0 }} onClick={() => { const r = startStartupFromPhone(state, startupName); onUpdateState(r.state); setFeedback(r.message); }}>
                    去注册
                  </button>
                </div>
              </div>
            )}

            <hr className="divider" />
            <div className="small-muted">动态在招岗位</div>
            {state.jobOffers.map((offer) => (
              <div key={offer.id} className="list-card">
                <div className="notif-head">
                  <strong>{offer.companyName} · {offer.tier}</strong>
                  <span className="mono-num" style={{ color: 'var(--amber)' }}>¥{offer.monthlySalary.toLocaleString()}/月</span>
                </div>
                <div style={{ fontSize: 12 }}>宣传：{offer.pitch}</div>
                <div className="small-muted" style={{ color: '#d09b8d' }}>真相：{offer.hiddenTruth}</div>
                <button type="button" onClick={() => { const r = applyToJobOffer(state, offer.id, GAME_DATASET); onUpdateState(r.state); setFeedback(r.message); }}>
                  接受 Offer 并跳槽
                </button>
              </div>
            ))}
          </>
        )}

        {app === 'contacts' && (
          <>
            {selectedNpcId ? (() => {
              const tpl = GAME_DATASET.npcs.find((n) => n.id === selectedNpcId);
              const nst = state.npcs[selectedNpcId];
              if (!tpl || !nst) return null;
              return (
                <div className="list-card">
                  <button type="button" className="btn-ghost" onClick={() => setSelectedNpcId(null)} style={{ alignSelf: 'flex-start' }}>
                    ← 返回通讯录
                  </button>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <PixelPortrait appearance={tpl.appearance} expression="neutral" size={56} alt={tpl.name} />
                    <div>
                      <strong>{tpl.name}</strong>
                      <div className="small-muted">{nst.currentCompanyName} · {nst.currentRole}</div>
                      <div className="small-muted">好感：{nst.affinity} / 100 · {nst.married ? '已婚' : '未婚'}</div>
                    </div>
                  </div>
                  <div className="small-muted">性格：{tpl.personality}</div>
                  <div className="small-muted">口头禅：{tpl.catchphrase}</div>
                  <hr className="divider" />
                  <strong style={{ fontSize: 12 }}>Ta 记住的关于你的事</strong>
                  {nst.memories.length === 0 ? (
                    <div className="small-muted">暂时还没有深刻交集。</div>
                  ) : (
                    nst.memories.map((m, i) => (
                      <div key={i} className="small-muted">• [{m.year}.{m.month}] {m.summary}</div>
                    ))
                  )}
                </div>
              );
            })() : (
              GAME_DATASET.npcs.map((tpl) => {
                const nst = state.npcs[tpl.id];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className="list-card"
                    style={{ textAlign: 'left', flexDirection: 'row', alignItems: 'center', gap: 10 }}
                    onClick={() => setSelectedNpcId(tpl.id)}
                  >
                    <PixelPortrait appearance={tpl.appearance} expression="neutral" size={40} alt={tpl.name} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{tpl.name} <span className="small-muted">{nst?.currentRole ?? tpl.roleTitle}</span></div>
                      <div className="small-muted">{nst?.currentCompanyName} · 记忆 {nst?.memories.length ?? 0} 条</div>
                    </div>
                  </button>
                );
              })
            )}
          </>
        )}

        {app === 'moments' && (
          <>
            {state.moments.map((m) => (
              <div key={m.id} className="list-card">
                <div className="notif-head">
                  <strong>{m.authorName} <span className="small-muted">{m.authorRole}</span></strong>
                  <span className="mono-num">{m.year}.{m.month}</span>
                </div>
                <div>{m.text}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="chip-btn"
                    style={{ color: m.likedByPlayer ? 'var(--amber)' : 'var(--text-secondary)' }}
                    onClick={() => onUpdateState(toggleLikeMoment(state, m.id))}
                  >
                    {m.likedByPlayer ? '已赞' : '赞'} ({m.likes})
                  </button>
                </div>
                {m.comments.map((cm, i) => (
                  <div key={i} className="small-muted" style={{ paddingLeft: 8, borderLeft: '2px solid #34302a' }}>
                    {cm.authorName}：{cm.text}
                  </div>
                ))}
              </div>
            ))}
          </>
        )}

        {app === 'calendar' && (
          <>
            <div className="stats-2col">
              <div className="stat-cell">
                <div className="stat-cell-label">当前时间</div>
                <div className="stat-cell-val">{state.year}.{state.month}</div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">宏观经济周期</div>
                <div className="stat-cell-val">
                  {state.macroCycle === 'boom' ? '顺风扩张' : state.macroCycle === 'stable' ? '温和震荡' : '寒冬收缩'}
                </div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">公司经营状态</div>
                <div className="stat-cell-val">
                  {state.companyStatus === 'hypergrowth' ? '高速扩张' : state.companyStatus === 'healthy' ? '经营健康' : state.companyStatus === 'stagnant' ? '增长停滞' : state.companyStatus === 'cost_cutting' ? '降本增效' : '危机裁员'}
                </div>
              </div>
              <div className="stat-cell">
                <div className="stat-cell-label">每月固定房租/月供</div>
                <div className="stat-cell-val mono-num">
                  ¥{(state.economy.housing === 'owned_apartment' ? state.economy.mortgageMonthly : state.economy.rentMonthly).toLocaleString()}
                </div>
              </div>
            </div>
            <hr className="divider" />
            <div className="small-muted">人生履历时间线</div>
            {[...state.timeline].reverse().slice(0, 30).map((t, i) => (
              <div key={i} className="list-card">
                <span className="mono-num small-muted">{t.year}.{String(t.month).padStart(2, '0')} · {t.age} 岁</span>
                <span style={{ fontSize: 12 }}>{t.text}</span>
              </div>
            ))}
          </>
        )}

        {app === 'evidence' && (
          <>
            <div className="notice-bar">
              关键纠纷（甩锅 / PIP / 恶意调岗 / 劳动仲裁）时，证据袋决定你能拿到 0、N+1 还是 2N 反杀。
            </div>
            {state.evidence.length === 0 ? (
              <p className="small-muted">证据袋目前是空的。可在晚间行动中选择「整理证据链」，或在剧情关键节点保留邮件与底稿。</p>
            ) : (
              state.evidence.map((ev) => (
                <div key={ev.id} className="list-card">
                  <div className="notif-head">
                    <strong style={{ color: 'var(--amber)' }}>{ev.title}</strong>
                    <span className="mono-num">{ev.year}.{ev.month}</span>
                  </div>
                  <div className="small-muted">{ev.summary}</div>
                  <div className="small-muted">
                    来源公司：{ev.companyName} · 适用：{ev.tags.map((t) => ({ blame: '防甩锅', pip: '抗PIP', transfer: '防调岗', arbitration: '仲裁维权' })[t]).join(' / ')}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {app === 'profile' && (
          <>
            <div className="list-card">
              <strong>{state.profile.name} · {state.age} 岁 · {state.tier} {getTierLabel(state.tier)}</strong>
              <div className="small-muted">
                回旋镖已触发：重演 {state.counters.boomerangRepeatCount} 次 / 破局 {state.counters.boomerangBreakCount} 次
              </div>
              <div className="small-muted">
                已解锁跨周目结局：{meta.unlockedEndings.length} / {GAME_DATASET.endings.length} · 成就：{meta.unlockedAchievements.length} / {GAME_DATASET.achievements.length}
              </div>
            </div>
            <div className="stats-2col">
              {STAT_LABELS.map(({ key, label }) => {
                const val = state.stats[key];
                const barColor = key === 'health' || key === 'sanity' ? (val < 35 ? 'var(--vermilion)' : 'var(--sage)') : 'var(--amber)';
                return (
                  <div key={key} className="stat-cell">
                    <div className="vital-label">
                      <span>{label}</span>
                      <span className="mono-num">{val}</span>
                    </div>
                    <div className="pixel-bar" style={{ marginTop: 4 }}>
                      <div className="pixel-bar-fill" style={{ width: `${val}%`, background: barColor }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="small-muted">提示：职场里有些账本不会写进档案里，请从他人的眼神和事件结果中自行体味。</p>
          </>
        )}
      </div>
    </dialog>
  );
};
