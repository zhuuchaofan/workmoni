import React, { useState } from 'react';
import { getPlayerAppearance } from '../art/portraits';
import type { FamilyBackground, Gender, Major, Personality, PlayerProfile } from '../core/types';
import { PixelPortrait } from './PixelPortrait';

const RANDOM_NAMES = ['林远', '陈屿', '周明远', '苏晚', '顾知行', '许安然', '何舟', '郑一鸣', '陆清晏', '吴念'];

const MAJORS: { id: Major; label: string }[] = [
  { id: 'cs', label: '计算机 / 理工' },
  { id: 'finance', label: '金融 / 财会' },
  { id: 'design', label: '设计 / 美术' },
  { id: 'media', label: '新闻 / 传播' },
  { id: 'mech', label: '机械 / 制造' },
  { id: 'mgmt', label: '工商 / 管理' },
];

const BACKGROUNDS: { id: FamilyBackground; label: string; hint: string }[] = [
  { id: 'small_town', label: '县城普通家庭', hint: '初始存款 ¥3,268，稳当起步' },
  { id: 'working_class', label: '工薪双职工', hint: '初始存款 ¥6,268' },
  { id: 'middle_class', label: '小康有缓冲', hint: '初始存款 ¥16,268，无家庭债务压力' },
  { id: 'debt_family', label: '家里尚有负债', hint: '初始存款 ¥3,268，后期需分担赡养' },
];

const PERSONALITIES: { id: Personality; label: string }[] = [
  { id: 'pragmatic', label: '务实克制' },
  { id: 'idealistic', label: '理想主义' },
  { id: 'ambitious', label: '野心进取' },
  { id: 'cautious', label: '谨慎留痕' },
  { id: 'slacker', label: '清醒养生' },
];

interface CharacterCreatorProps {
  onConfirm: (profile: PlayerProfile) => void;
  onCancel: () => void;
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onConfirm, onCancel }) => {
  const [name, setName] = useState('林远');
  const [gender, setGender] = useState<Gender>('male');
  const [major, setMajor] = useState<Major>('cs');
  const [familyBackground, setFamilyBackground] = useState<FamilyBackground>('small_town');
  const [personality, setPersonality] = useState<Personality>('pragmatic');

  const rollName = () => {
    const next = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    setName(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      name: name.trim() || '林远',
      gender,
      major,
      familyBackground,
      personality,
    });
  };

  return (
    <form className="main-panel" onSubmit={handleSubmit}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <PixelPortrait
          appearance={getPlayerAppearance(gender, 'P0', 22)}
          expression="neutral"
          size={72}
          alt="主角像素预览"
        />
        <div>
          <h1 style={{ margin: 0, fontSize: 18 }}>入职档案登记</h1>
          <p className="small-muted" style={{ margin: '4px 0 0' }}>
            2024 年 6 月 · 22 岁应届毕业生
          </p>
        </div>
      </div>

      <div className="form-row">
        <label className="form-label" htmlFor="player-name-input">姓名</label>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            id="player-name-input"
            className="text-input"
            value={name}
            maxLength={8}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <button type="button" onClick={rollName} style={{ flexShrink: 0 }}>随机</button>
        </div>
      </div>

      <div className="form-row">
        <span className="form-label">性别形象</span>
        <div className="chip-grid">
          {([['male', '男'], ['female', '女'], ['nonbinary', '中性']] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip-btn ${gender === id ? 'active' : ''}`}
              onClick={() => setGender(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-row">
        <span className="form-label">大学专业</span>
        <div className="chip-grid">
          {MAJORS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip-btn ${major === m.id ? 'active' : ''}`}
              onClick={() => setMajor(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-row">
        <span className="form-label">家庭背景</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {BACKGROUNDS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`chip-btn ${familyBackground === b.id ? 'active' : ''}`}
              style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}
              onClick={() => setFamilyBackground(b.id)}
            >
              <span>{b.label}</span>
              <span className="small-muted">{b.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="form-row">
        <span className="form-label">初始性格</span>
        <div className="chip-grid">
          {PERSONALITIES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip-btn ${personality === p.id ? 'active' : ''}`}
              onClick={() => setPersonality(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 10 }}>
        <button type="button" className="btn-ghost" onClick={onCancel} style={{ flex: 1 }}>
          返回
        </button>
        <button type="submit" className="btn-primary" style={{ flex: 2 }}>
          拎着简历出门
        </button>
      </div>
    </form>
  );
};
