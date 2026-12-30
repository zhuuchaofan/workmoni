import React, { useEffect, useRef } from 'react';
import { PixelIcon } from '../art/icons';
import { getTierLabel } from '../core/tiers';
import type { PayslipRecord } from '../core/types';

interface PayslipDialogProps {
  payslip: PayslipRecord | null;
  onlyMajor: boolean;
  onToggleOnlyMajor: (val: boolean) => void;
  onClose: () => void;
}

export const PayslipDialog: React.FC<PayslipDialogProps> = ({
  payslip,
  onlyMajor,
  onToggleOnlyMajor,
  onClose,
}) => {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (payslip && !dialog.open) {
      dialog.showModal();
    } else if (!payslip && dialog.open) {
      dialog.close();
    }
  }, [payslip]);

  const handleClose = () => {
    if (ref.current) ref.current.returnValue = '';
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="payslip-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >
      {payslip && (
        <>
          <div className="dlg-header">
            <h1 id="payslip-dialog-title" className="dlg-title">
              <PixelIcon name="payslip" size={16} />
              工资回执单 · {payslip.year}.{String(payslip.month).padStart(2, '0')}
            </h1>
            <button type="button" className="icon-btn btn-ghost" aria-label="关闭工资条" onClick={handleClose}>
              <PixelIcon name="close" size={16} />
            </button>
          </div>
          <div className="dlg-body">
            <div className="small-muted">
              {payslip.companyName} · {payslip.tier} {getTierLabel(payslip.tier)} · {payslip.age} 岁
            </div>
            <table className="payslip-table">
              <tbody>
                <tr><td>基本工资</td><td>¥{payslip.baseSalary.toLocaleString()}</td></tr>
                <tr><td>绩效奖金</td><td>¥{payslip.perfBonus.toLocaleString()}</td></tr>
                {payslip.yearEndBonus > 0 && (
                  <tr><td style={{ color: 'var(--amber)' }}>年终奖</td><td style={{ color: 'var(--amber)' }}>¥{payslip.yearEndBonus.toLocaleString()}</td></tr>
                )}
                {payslip.overtimePay > 0 && (
                  <tr><td>加班津贴（{payslip.overtimeHours}h）</td><td>¥{payslip.overtimePay.toLocaleString()}</td></tr>
                )}
                <tr><td><strong>税前应发</strong></td><td><strong>¥{payslip.grossPay.toLocaleString()}</strong></td></tr>
                <tr><td>养老 / 医疗 / 失业保险</td><td>-¥{(payslip.pension + payslip.medical + payslip.unemployment).toLocaleString()}</td></tr>
                <tr><td>住房公积金（个人）</td><td>-¥{payslip.housingFundPersonal.toLocaleString()}</td></tr>
                <tr><td>专项附加扣除基数</td><td>¥{payslip.specialDeduction.toLocaleString()}</td></tr>
                <tr><td>个人所得税</td><td>-¥{payslip.incomeTax.toLocaleString()}</td></tr>
                <tr><td><strong>实发到账</strong></td><td style={{ color: 'var(--sage)', fontWeight: 700 }}>¥{payslip.netPay.toLocaleString()}</td></tr>
                <tr><td>房租 / 房贷支出</td><td>-¥{payslip.rentOrMortgage.toLocaleString()}</td></tr>
                <tr><td>生活与家庭固定支出</td><td>-¥{(payslip.livingCost + payslip.otherExpense).toLocaleString()}</td></tr>
                <tr>
                  <td><strong>本月净结余</strong></td>
                  <td style={{ color: payslip.netCashFlow >= 0 ? 'var(--amber)' : 'var(--vermilion)', fontWeight: 700 }}>
                    {payslip.netCashFlow >= 0 ? '+' : ''}¥{payslip.netCashFlow.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="notice-bar">
              {payslip.comment}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={onlyMajor}
                onChange={(e) => onToggleOnlyMajor(e.target.checked)}
              />
              仅在调薪/年终奖/变动时主动弹出（其余自动归档至手机）
            </label>

            <button type="button" className="btn-primary" onClick={handleClose} autoFocus>
              收好回执
            </button>
          </div>
        </>
      )}
    </dialog>
  );
};
