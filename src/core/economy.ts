import { nextFloat } from './rng';
import type { CareerTier, EconomyState, MacroCycle, PayslipRecord } from './types';

export const SOCIAL_INSURANCE_CAP = 35000;
export const TAX_THRESHOLD = 5000;
export const LOCAL_AVG_SALARY_3X_CAP = 36921; // 法定 N+1 封顶参考基数

/** 中国个人所得税月度换算 7 级超额累进税率表 */
const TAX_BRACKETS: readonly { limit: number; rate: number; quickDeduction: number }[] = [
  { limit: 3000, rate: 0.03, quickDeduction: 0 },
  { limit: 12000, rate: 0.1, quickDeduction: 210 },
  { limit: 25000, rate: 0.2, quickDeduction: 1410 },
  { limit: 35000, rate: 0.25, quickDeduction: 2660 },
  { limit: 55000, rate: 0.3, quickDeduction: 4410 },
  { limit: 80000, rate: 0.35, quickDeduction: 7160 },
  { limit: Infinity, rate: 0.45, quickDeduction: 15160 },
];

export function calculateMonthlyIncomeTax(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0;
  for (const bracket of TAX_BRACKETS) {
    if (taxableIncome <= bracket.limit) {
      return Math.max(0, Math.round((taxableIncome * bracket.rate - bracket.quickDeduction) * 100) / 100);
    }
  }
  return 0;
}

export function calculateMortgagePayment(principal: number, annualRate: number, totalMonths: number): number {
  if (principal <= 0 || totalMonths <= 0) return 0;
  const r = annualRate / 12;
  if (r <= 0) return Math.round(principal / totalMonths);
  const factor = Math.pow(1 + r, totalMonths);
  return Math.round((principal * r * factor) / (factor - 1));
}

export function calculateSeverance(
  monthlySalary: number,
  monthsAtCompany: number,
  mode: 'N+1' | '2N' | 'none',
  useLegalCap = true,
): number {
  if (mode === 'none' || monthlySalary <= 0) return 0;
  const fullYears = Math.floor(monthsAtCompany / 12);
  const remMonths = monthsAtCompany % 12;
  const nRaw = fullYears + (remMonths >= 6 ? 1 : remMonths > 0 ? 0.5 : fullYears === 0 ? 0.5 : 0);
  const nCapped = useLegalCap ? Math.min(nRaw, 12) : nRaw;
  const base = useLegalCap ? Math.min(monthlySalary, LOCAL_AVG_SALARY_3X_CAP) : monthlySalary;

  if (mode === 'N+1') {
    return Math.round(base * nCapped + monthlySalary);
  }
  return Math.round(base * nCapped * 2);
}

const PAYSLIP_COMMENTS = {
  zeroIncome: [
    '本月工资为零，但你的房东并未因此放过你。',
    '没有薪资进账，好消息是本月个税也成功避开了。',
  ],
  highTax: [
    '扣掉的个税够你大学时期吃半年食堂了，恭喜进入光荣纳税人序列。',
    '看到应发和实发的差额时，你终于理解了什么叫“税前吹牛，税后做人”。',
    '财政感谢你的贡献，你看着银行卡余额沉默了三秒。',
  ],
  heavyOvertime: [
    '折算成时薪后，这笔钱还没楼下煎饼摊大妈早上五点的流水体面。',
    '你出卖了深夜的睡眠，换回了一张排版还挺工整的电子回执。',
  ],
  yearEndBonus: [
    '年终奖终于落地。它没有实现财富自由，但足够让你暂缓看招聘软件三天。',
    '扣除税费后，这笔奖金刚好够把过去一年的精神损失折价回收一部分。',
  ],
  mortgageTight: [
    '工资到账 0.3 秒后自动划给银行，你只是资金从公司流向房贷的中转站。',
    '恭喜，本月的你成功为钢筋水泥又贡献了一块瓷砖的利息。',
  ],
  lowMargin: [
    '扣除房租和吃饭后，你本月存下的钱甚至买不起一把好一点的人体工学椅。',
    '活下来了，但离攒够退路还有很远的距离。',
  ],
  startupSalary: [
    '作为创始人，你给自己开了象征性工资。投资人称之为“共克时艰”，银行卡称之为“缺钱”。',
    '公司账上的现金流才是你的心跳监测仪，至于工资条，图个仪式感。',
  ],
  normal: [
    '又一个月准时发薪，这是成年人世界里最克制的温柔。',
    '没有惊喜，没有暴雷，像一杯放温了的速溶美式。',
    '财务系统准时打款。你的青春折旧费已按月计提。',
    '五险一金扣得干干净净，至少老了以后还有一张排长队的凭证。',
    '工资条已经归档，明天 9:30 记得照常打卡。',
  ],
  boom: [
    '行业顺风时，连会议室的矿泉水瓶都显得格外大方。',
    '绩效多发了一点，你差点以为自己真的不可替代。',
  ],
  winter: [
    '寒冬里工资按时到账，HR 已经用眼神暗示你应该感恩。',
    '没有涨薪，没有裁员，在这个年份已经算某种隐形福利。',
  ],
  highSavings: [
    '结余看着不错，但你心里清楚这只是你还没生大病、还没被裁员前的账面数字。',
    '账户数字稳步上涨，焦虑却并没有按相同比例下降。',
  ],
};

function pickPayslipComment(params: {
  grossPay: number;
  incomeTax: number;
  yearEndBonus: number;
  overtimeHours: number;
  rentOrMortgage: number;
  netCashFlow: number;
  macroCycle: MacroCycle;
  isStartup: boolean;
  month: number;
  year: number;
}): string {
  const idx = (params.year * 12 + params.month) % 10;
  if (params.grossPay <= 0) return PAYSLIP_COMMENTS.zeroIncome[idx % PAYSLIP_COMMENTS.zeroIncome.length];
  if (params.isStartup) return PAYSLIP_COMMENTS.startupSalary[idx % PAYSLIP_COMMENTS.startupSalary.length];
  if (params.yearEndBonus > 0) return PAYSLIP_COMMENTS.yearEndBonus[idx % PAYSLIP_COMMENTS.yearEndBonus.length];
  if (params.incomeTax >= 5000) return PAYSLIP_COMMENTS.highTax[idx % PAYSLIP_COMMENTS.highTax.length];
  if (params.overtimeHours >= 45) return PAYSLIP_COMMENTS.heavyOvertime[idx % PAYSLIP_COMMENTS.heavyOvertime.length];
  if (params.rentOrMortgage > 0 && params.rentOrMortgage / Math.max(1, params.grossPay) > 0.35) {
    return PAYSLIP_COMMENTS.mortgageTight[idx % PAYSLIP_COMMENTS.mortgageTight.length];
  }
  if (params.netCashFlow < 1500) return PAYSLIP_COMMENTS.lowMargin[idx % PAYSLIP_COMMENTS.lowMargin.length];
  if (params.netCashFlow >= 25000) return PAYSLIP_COMMENTS.highSavings[idx % PAYSLIP_COMMENTS.highSavings.length];
  if (params.macroCycle === 'winter' && idx % 2 === 0) {
    return PAYSLIP_COMMENTS.winter[idx % PAYSLIP_COMMENTS.winter.length];
  }
  if (params.macroCycle === 'boom' && idx % 3 === 0) {
    return PAYSLIP_COMMENTS.boom[idx % PAYSLIP_COMMENTS.boom.length];
  }
  return PAYSLIP_COMMENTS.normal[idx % PAYSLIP_COMMENTS.normal.length];
}

export interface MonthlyPayrollInput {
  year: number;
  month: number;
  age: number;
  companyName: string;
  tier: CareerTier;
  employed: boolean;
  baseSalary: number;
  housingFundRate: number;
  perfBonus: number;
  yearEndBonus: number;
  overtimePay: number;
  overtimeHours: number;
  specialDeduction: number;
  rentOrMortgage: number;
  livingCost: number;
  otherExpense: number;
  macroCycle: MacroCycle;
  isStartup: boolean;
  hasMajorChange: boolean;
}

export function calculateMonthlyPayroll(input: MonthlyPayrollInput): PayslipRecord {
  const grossPay = input.employed
    ? Math.max(0, Math.round(input.baseSalary + input.perfBonus + input.yearEndBonus + input.overtimePay))
    : 0;

  const insuranceBase = input.employed
    ? Math.min(Math.max(4800, input.baseSalary), SOCIAL_INSURANCE_CAP)
    : 0;

  const pension = Math.round(insuranceBase * 0.08);
  const medical = Math.round(insuranceBase * 0.02 + (input.employed ? 3 : 0));
  const unemployment = Math.round(insuranceBase * 0.005);
  const housingFundPersonal = Math.round(insuranceBase * input.housingFundRate);
  const housingFundCompany = housingFundPersonal;

  const socialTotal = pension + medical + unemployment + housingFundPersonal;
  const taxableRegular = Math.max(0, grossPay - input.yearEndBonus - socialTotal - TAX_THRESHOLD - input.specialDeduction);
  const regularTax = input.employed ? calculateMonthlyIncomeTax(taxableRegular) : 0;

  // 年终奖单独计税简化月度折算
  let bonusTax = 0;
  if (input.yearEndBonus > 0) {
    const monthlyEquivalent = input.yearEndBonus / 12;
    let rate = 0.03;
    let qd = 0;
    for (const b of TAX_BRACKETS) {
      if (monthlyEquivalent <= b.limit) {
        rate = b.rate;
        qd = b.quickDeduction;
        break;
      }
    }
    bonusTax = Math.max(0, Math.round((input.yearEndBonus * rate - qd) * 100) / 100);
  }

  const incomeTax = Math.round(regularTax + bonusTax);
  const netPay = Math.max(0, Math.round(grossPay - socialTotal - incomeTax));
  const netCashFlow = Math.round(netPay - input.rentOrMortgage - input.livingCost - input.otherExpense);

  const comment = pickPayslipComment({
    grossPay,
    incomeTax,
    yearEndBonus: input.yearEndBonus,
    overtimeHours: input.overtimeHours,
    rentOrMortgage: input.rentOrMortgage,
    netCashFlow,
    macroCycle: input.macroCycle,
    isStartup: input.isStartup,
    month: input.month,
    year: input.year,
  });

  return {
    id: `ps_${input.year}_${String(input.month).padStart(2, '0')}`,
    year: input.year,
    month: input.month,
    age: input.age,
    companyName: input.companyName,
    tier: input.tier,
    baseSalary: Math.round(input.baseSalary),
    perfBonus: Math.round(input.perfBonus),
    yearEndBonus: Math.round(input.yearEndBonus),
    overtimePay: Math.round(input.overtimePay),
    grossPay,
    pension,
    medical,
    unemployment,
    housingFundPersonal,
    housingFundCompany,
    specialDeduction: Math.round(input.specialDeduction),
    incomeTax,
    netPay,
    rentOrMortgage: Math.round(input.rentOrMortgage),
    livingCost: Math.round(input.livingCost),
    otherExpense: Math.round(input.otherExpense),
    netCashFlow,
    overtimeHours: Math.round(input.overtimeHours),
    comment,
    hasMajorChange: input.hasMajorChange,
  };
}

export function getSpecialDeduction(econ: EconomyState): number {
  let ded = 0;
  if (econ.housing === 'owned_apartment' && econ.mortgageBalance > 0) {
    ded += 1000;
  } else {
    ded += 1500;
  }
  if (econ.hasChild) ded += 2000;
  if (econ.parentsNeedCare) ded += 2000;
  return ded;
}

export function getNetWorth(econ: EconomyState): number {
  const startupValue =
    econ.startup.active && econ.startup.stage !== 'bankrupt'
      ? Math.max(0, Math.round(econ.startup.companyCash * (econ.startup.equityPct / 100)))
      : 0;
  return Math.round(
    econ.cash + econ.safeInvest + econ.stockInvest + startupValue - econ.mortgageBalance - econ.carLoanBalance,
  );
}

export function applyMonthlyInvestmentReturns(
  econ: EconomyState,
  macroCycle: MacroCycle,
  rngState: number,
): number {
  let nextRng = rngState;
  if (econ.safeInvest > 0) {
    const annual = macroCycle === 'boom' ? 0.036 : macroCycle === 'stable' ? 0.029 : 0.023;
    econ.safeInvest = Math.round(econ.safeInvest * (1 + annual / 12));
  }
  if (econ.stockInvest > 0) {
    const step = nextFloat(nextRng);
    nextRng = step.state;
    const baseDrift = macroCycle === 'boom' ? 0.015 : macroCycle === 'stable' ? 0.004 : -0.009;
    const swing = (step.value - 0.5) * 0.14;
    const mult = Math.max(0.75, 1 + baseDrift + swing);
    econ.stockInvest = Math.round(econ.stockInvest * mult);
  }
  return nextRng;
}

export function sanitizeMoney(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val);
}
