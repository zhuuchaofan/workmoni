import type { DisputeType, EvidenceItem, GameState } from './types';

export interface DisputeResolution {
  outcome: 'counter_win' | 'full_compensation' | 'partial_hold' | 'crushed';
  evidenceUsed: EvidenceItem[];
  totalPower: number;
  severanceMode: '2N' | 'N+1' | 'none';
  narrative: string;
}

export function getMatchingEvidence(
  evidenceList: readonly EvidenceItem[],
  disputeType: DisputeType,
  companyId?: string,
): EvidenceItem[] {
  return evidenceList.filter((item) => {
    const tagOk = item.tags.includes(disputeType) || (disputeType === 'arbitration' && item.tags.length > 0);
    const companyOk = !companyId || item.companyId === companyId || item.kind === 'audio_memo';
    return tagOk && companyOk;
  });
}

export function getEvidencePowerForDispute(
  evidenceList: readonly EvidenceItem[],
  disputeType: DisputeType,
  companyId?: string,
): number {
  return getMatchingEvidence(evidenceList, disputeType, companyId).reduce((acc, item) => acc + item.power, 0);
}

/**
 * 使用证据袋结算甩锅、PIP、恶意调岗或劳动仲裁。
 */
export function resolveDisputeWithEvidence(
  state: GameState,
  disputeType: DisputeType,
): DisputeResolution {
  const matched = getMatchingEvidence(state.evidence, disputeType, state.companyId);
  const totalPower = matched.reduce((sum, e) => sum + e.power, 0);

  if (disputeType === 'arbitration') {
    if (totalPower >= 55) {
      return {
        outcome: 'counter_win',
        evidenceUsed: matched,
        totalPower,
        severanceMode: '2N',
        narrative: `仲裁庭上你把 ${matched.length} 份邮件与录音逐一摊开。公司法务翻了十秒钟，脸色一沉，当庭申请休庭调解——最终按 2N 赔付。`,
      };
    }
    if (totalPower >= 28) {
      return {
        outcome: 'full_compensation',
        evidenceUsed: matched,
        totalPower,
        severanceMode: 'N+1',
        narrative: `你的底稿和截图虽然没做到一剑封喉，但足够证明程序瑕疵。公司不想拖入公开裁判，同意按法定 N+1 足额结清。`,
      };
    }
    return {
      outcome: 'crushed',
      evidenceUsed: matched,
      totalPower,
      severanceMode: 'none',
      narrative: `口说无凭。对方 HR 拿出了签过字的考勤记录和“自愿沟通纪要”，你只带着一肚子委屈和一纸不予支持离开了调解室。`,
    };
  }

  if (totalPower >= 50) {
    return {
      outcome: 'counter_win',
      evidenceUsed: matched,
      totalPower,
      severanceMode: 'N+1',
      narrative: `你平静地把抄送邮件和群聊截图发进了复盘群，没有多说一个脏字。十分钟后，这场针对你的发难突然改名叫“流程误会”。`,
    };
  }
  if (totalPower >= 24) {
    return {
      outcome: 'partial_hold',
      evidenceUsed: matched,
      totalPower,
      severanceMode: 'N+1',
      narrative: `手里留着的那点记录没能让你反杀，但让对方意识到硬压下去会很难看。最后双方体面谈妥了 N+1 或缓期处理。`,
    };
  }
  return {
    outcome: 'crushed',
    evidenceUsed: matched,
    totalPower,
    severanceMode: 'none',
    narrative: `翻遍聊天记录，全是语音和“口头沟通一下”。你没有任何可以自证清白的凭证，只能把这一笔账硬生生吞下去。`,
  };
}

export function createEvidenceFromDraft(
  state: GameState,
  draft: Omit<EvidenceItem, 'companyId' | 'companyName' | 'year' | 'month' | 'sourceEventId'>,
  sourceEventId: string,
): EvidenceItem {
  return {
    ...draft,
    companyId: state.companyId,
    companyName: state.companyName,
    year: state.year,
    month: state.month,
    sourceEventId,
  };
}
