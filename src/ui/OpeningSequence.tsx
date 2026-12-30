import React, { useEffect, useState } from 'react';
import { PixelIcon } from '../art/icons';
import { soundEngine } from '../audio/soundEngine';
import { PixelStage } from './PixelStage';

interface OpeningSequenceProps {
  onFinish: () => void;
}

const NOTIFS = [
  {
    id: 'mom',
    cls: 'mom',
    sender: '微信 · 妈妈',
    time: '23:14',
    text: '到了出租屋报个平安。钱不够跟妈说，别总吃泡面。',
  },
  {
    id: 'bank',
    cls: 'bank',
    sender: '银行短信 · 尾号 1024',
    time: '23:15',
    text: '您账户于 06 月 18 日支出房租押金后，当前可用余额人民币 3,268.00 元。',
  },
  {
    id: 'landlord',
    cls: '',
    sender: '微信 · 房东刘叔',
    time: '23:16',
    text: '下月 1 号交房租 1,850，水电另外按表算，别忘了。',
  },
  {
    id: 'hr',
    cls: 'hr',
    sender: '邮件 · 星跃互动 HR',
    time: '23:18',
    text: '【面试邀请】我们是一家充满活力、扁平化管理、拥有无限发展潜力的团队，期待您的加入！',
  },
];

export const OpeningSequence: React.FC<OpeningSequenceProps> = ({ onFinish }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers: number[] = [];
    for (let i = 1; i <= NOTIFS.length + 1; i++) {
      timers.push(
        window.setTimeout(() => {
          setStep(i);
          if (i <= NOTIFS.length) {
            soundEngine.playCue('message');
          } else {
            soundEngine.playCue('stamp');
          }
        }, i * 1100),
      );
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const showTitle = step >= NOTIFS.length + 1;

  return (
    <div className="menu-screen">
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '6px 10px', background: '#161411' }}>
        <button
          type="button"
          className="btn-ghost"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}
          onClick={() => {
            soundEngine.unlock();
            onFinish();
          }}
        >
          <PixelIcon name="skip" size={14} />
          跳过开场
        </button>
      </div>

      <PixelStage
        scene="rental_room"
        mood="rain_night"
        housing="partition"
        tierRank={0}
        married={false}
        hasChild={false}
        health={85}
        sanity={80}
        tag="2024 · 雨夜出租屋"
      />

      {!showTitle ? (
        <div className="opening-notifs">
          {NOTIFS.slice(0, step).map((n) => (
            <div key={n.id} className={`notif-item ${n.cls}`}>
              <div className="notif-head">
                <strong>{n.sender}</strong>
                <span className="mono-num">{n.time}</span>
              </div>
              <div>{n.text}</div>
            </div>
          ))}
          {step === 0 && (
            <p className="small-muted" style={{ textAlign: 'center', paddingTop: 20 }}>
              窗外的雨声敲着防盗网，老旧笔记本风扇嗡嗡作响。
            </p>
          )}
        </div>
      ) : (
        <div className="title-block">
          <h1 className="game-title">您已通过面试</h1>
          <p className="game-subtitle">恭喜你，苦日子开始了。</p>
          <div style={{ marginTop: 24 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', padding: '12px' }}
              onClick={() => {
                soundEngine.unlock();
                onFinish();
              }}
            >
              进入主菜单
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
