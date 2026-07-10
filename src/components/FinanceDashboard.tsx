/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Trash2,
  PieChart as PieIcon,
  Flag,
  Sparkles,
  Award,
  AlertCircle,
  PiggyBank,
  Check,
  ArrowLeftRight
} from 'lucide-react';
import { Transaction, Goal, NamiPersona, TransactionCategory, GoalCategory } from '../types';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import confetti from 'canvas-confetti';
import { parseAmount, formatAmount, handleAmountTyping } from '../utils/amountUtils';

interface FinanceDashboardProps {
  transactions: Transaction[];
  goals: Goal[];
  persona: NamiPersona;
  onAddTransaction: (type: 'income' | 'expense', amount: number, category: string, desc: string) => void;
  onDeleteTransaction: (id: string) => void;
  onAddGoal: (goal: Goal) => void;
  onUpdateGoalProgress: (id: string, amount: number) => void;
  onDeleteGoal: (id: string) => void;
  activeSection?: 'stats' | 'wallet' | 'goals' | 'all';
}

const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  'Food & Drink': '#6366f1', // Indigo
  'Salary': '#10b981', // Emerald
  'Bills': '#f59e0b', // Amber
  'Shopping': '#ec4899', // Pink
  'Entertainment': '#a855f7', // Purple
  'Transportation': '#06b6d4', // Cyan
  'Utilities': '#3b82f6', // Blue
  'Savings & Investment': '#84cc16', // Lime
  'Others': '#64748b', // Slate
};

export default function FinanceDashboard({
  transactions,
  goals,
  persona,
  onAddTransaction,
  onDeleteTransaction,
  onAddGoal,
  onUpdateGoalProgress,
  onDeleteGoal,
  activeSection = 'all',
}: FinanceDashboardProps) {
  // Input states
  const [showAddTx, setShowAddTx] = useState(false);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState<TransactionCategory>('Food & Drink');
  const [txAmount, setTxAmount] = useState('');
  const [txAmountRaw, setTxAmountRaw] = useState('');
  const [txDesc, setTxDesc] = useState('');

  const [showAddGoal, setShowAddGoal] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('savings');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalTargetRaw, setGoalTargetRaw] = useState('');

  const [contribGoalId, setContribGoalId] = useState<string | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribAmountRaw, setContribAmountRaw] = useState('');

  // Calculations
  const incomeTotal = transactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expenseTotal = transactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = incomeTotal - expenseTotal;

  // Pie chart category data preparation
  const expenseCategories = transactions.filter((t) => t.type === 'expense');
  const pieDataMap: Record<string, number> = {};
  expenseCategories.forEach((t) => {
    pieDataMap[t.category] = (pieDataMap[t.category] || 0) + t.amount;
  });
  const pieData = Object.entries(pieDataMap).map(([name, value]) => ({
    name,
    value,
  }));

  // Bar chart monthly summary preparation
  const barData = [
    {
      name: 'Tổng quan',
      'Thu nhập': incomeTotal,
      'Chi tiêu': expenseTotal,
    },
  ];

  const handleAddTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseAmount(txAmountRaw || txAmount);
    if (isNaN(amountNum) || amountNum <= 0 || !txDesc) return;

    onAddTransaction(txType, amountNum, txCategory, txDesc);
    setTxAmount('');
    setTxAmountRaw('');
    setTxDesc('');
    setShowAddTx(false);
  };

  const handleAddGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseAmount(goalTargetRaw || goalTarget);
    if (isNaN(targetNum) || targetNum <= 0 || !goalName) return;

    const newGoal: Goal = {
      id: Math.random().toString(),
      name: goalName,
      targetAmount: targetNum,
      currentAmount: 0,
      category: goalCategory,
      status: 'active',
    };

    onAddGoal(newGoal);
    setGoalName('');
    setGoalTarget('');
    setGoalTargetRaw('');
    setShowAddGoal(false);
  };

  const handleContribSubmit = (id: string) => {
    const amountNum = parseAmount(contribAmountRaw || contribAmount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    const goal = goals.find((g) => g.id === id);
    if (!goal) return;

    const updatedAmount = goal.currentAmount + amountNum;
    onUpdateGoalProgress(id, amountNum);

    // If goal is fully achieved, play beautiful confetti!
    if (updatedAmount >= goal.targetAmount) {
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#ec4899', '#10b981', '#f59e0b'],
      });
    }

    setContribGoalId(null);
    setContribAmount('');
    setContribAmountRaw('');
  };

  // Generate dynamic Nami financial insights based on persona and status
  const getDynamicInsight = (): { title: string; desc: string; type: 'warning' | 'positive' | 'neutral' } => {
    const expenseRatio = incomeTotal > 0 ? (expenseTotal / incomeTotal) * 100 : 0;
    const foodExpense = transactions
      .filter((t) => t.category === 'Food & Drink')
      .reduce((sum, t) => sum + t.amount, 0);

    if (persona === 'cute') {
      if (expenseRatio > 80) {
        return {
          title: 'Úi uôi, cứu ví cậu ơi! 😿',
          desc: `Ví tụt hơi mất rồi, cậu tiêu xài hết ${expenseRatio.toFixed(0)}% thu nhập luôn á. Tém tém lại xíu nha Nami thương cậu lắm đó! 🥰`,
          type: 'warning',
        };
      }
      if (foodExpense > expenseTotal * 0.4) {
        return {
          title: 'Tâm hồn ăn uống bự quá nha! 🌸',
          desc: `Hơn 40% chi tiêu là dành cho ăn uống rùi nè. Coi chừng mập mạp và rỗng túi nhen, hihi! Khoản này tốn khá bộn đó nha!`,
          type: 'neutral',
        };
      }
      return {
        title: 'Cậu siêu quá đi mất! 🎉',
        desc: `Số dư vẫn còn tận ${(balance).toLocaleString('vi-VN')}đ nè. Cậu quản lý tài chính chuẩn không cần chỉnh lun á! Yêu xế!`,
        type: 'positive',
      };
    } else if (persona === 'playful') {
      if (expenseRatio > 70) {
        return {
          title: 'Khuyến nghị: Tỷ lệ chi tiêu quá cao',
          desc: `Tỷ lệ chi tiêu hiện đang chiếm ${expenseRatio.toFixed(0)}% trên thu nhập. Bạn nên cân nhắc áp dụng quy tắc 50/30/20 và cắt giảm các khoản không thiết yếu để bảo toàn dòng tiền dự phòng.`,
          type: 'warning',
        };
      }
      return {
        title: 'Đánh giá cấu trúc tài chính ổn định',
        desc: `Cấu trúc thu chi hiện tại đang được cân bằng rất tốt. Bạn đang có dòng tiền dương đạt ${balance.toLocaleString('vi-VN')}đ. Đề xuất phân bổ 15% vào Quỹ Đầu Tư dài hạn.`,
        type: 'positive',
      };
    } else if (persona === 'humorous') {
      if (expenseRatio > 90) {
        return {
          title: 'Sắp cạp đất mà ăn rồi sếp ơi! 💸',
          desc: `Tiêu chi tiêu gì mà chiếm tận ${expenseRatio.toFixed(0)}% rồi! Kiểu này cuối tháng chắc Nami phải dắt sếp đi xin cơm chay thui chứ cứu sao nổi tầm này, haha!`,
          type: 'warning',
        };
      }
      return {
        title: 'Chủ tịch flex tài chính đỉnh nóc! 😎',
        desc: `Tiêu tiền kiểu này mà vẫn dư dả ${(balance).toLocaleString('vi-VN')}đ á? Đúng là đại gia giới tài chính, sếp đỉnh chóp thực sự nhen!`,
        type: 'positive',
      };
    } else {
      // Serious
      if (expenseRatio > 50) {
        return {
          title: 'CẢNH BÁO: KỶ LUẬT THU CHI BỊ PHÁ VỠ',
          desc: `Chi tiêu đang chiếm ${expenseRatio.toFixed(0)}% thu nhập. Bạn cần thực thi kỷ luật tiết kiệm nghiêm khắc ngay lập tức. Dừng tất cả mọi khoản mua sắm shopping vô ích.`,
          type: 'warning',
        };
      }
      return {
        title: 'Ghi nhận: Quản trị dòng tiền xuất sắc',
        desc: `Số dư khả dụng hiện tại là ${balance.toLocaleString('vi-VN')}đ. Hãy giữ vững ý chí kỷ luật này, tránh xa bẫy tiêu dùng cảm xúc để tích lũy tài sản nhanh nhất.`,
        type: 'positive',
      };
    }
  };

  const insight = getDynamicInsight();

  const transferTotal = transactions
    .filter((t) => t.type === 'expense' && (
      t.description.toLowerCase().includes('chuyển') ||
      t.description.toLowerCase().includes('qr') ||
      t.description.toLowerCase().includes('vietqr') ||
      t.description.toLowerCase().includes('chuyển khoản') ||
      t.description.toLowerCase().includes('gửi cho') ||
      t.description.toLowerCase().includes('chuyển tiền')
    ))
    .reduce((sum, t) => sum + t.amount, 0);

  const savingsTotal = goals.reduce((sum, g) => sum + g.currentAmount, 0);

  return (
    <div className="space-y-4">
      {/* Wallet overview - cards, balance, and insight */}
      {(activeSection === 'all' || activeSection === 'wallet') && (
        <>
          {/* 4 Financial Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Thu nhập */}
            <div className="bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-md rounded-2xl p-3.5 border border-emerald-500/10 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[110px]">
              <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-2 shrink-0">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-0.5">Thu nhập</span>
                <div className="text-sm md:text-base font-bold font-mono text-emerald-400 truncate">
                  {incomeTotal.toLocaleString('vi-VN')}đ
                </div>
              </div>
            </div>

            {/* Chi tiêu */}
            <div className="bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-md rounded-2xl p-3.5 border border-rose-500/10 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[110px]">
              <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-2 shrink-0">
                <TrendingDown className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-0.5">Chi tiêu</span>
                <div className="text-sm md:text-base font-bold font-mono text-rose-400 truncate">
                  {expenseTotal.toLocaleString('vi-VN')}đ
                </div>
              </div>
            </div>

            {/* Chuyển tiền */}
            <div className="bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-md rounded-2xl p-3.5 border border-sky-500/10 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[110px]">
              <div className="absolute top-0 right-0 w-16 h-16 bg-sky-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-2 shrink-0">
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-0.5">Chuyển tiền</span>
                <div className="text-sm md:text-base font-bold font-mono text-sky-400 truncate">
                  {transferTotal.toLocaleString('vi-VN')}đ
                </div>
              </div>
            </div>

            {/* Tiết kiệm */}
            <div className="bg-slate-900/40 backdrop-blur-xl/40 backdrop-blur-md rounded-2xl p-3.5 border border-purple-500/10 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[110px]">
              <div className="absolute top-0 right-0 w-16 h-16 bg-purple-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-2 shrink-0">
                <PiggyBank className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-0.5">Tiết kiệm</span>
                <div className="text-sm md:text-base font-bold font-mono text-purple-400 truncate">
                  {savingsTotal.toLocaleString('vi-VN')}đ
                </div>
              </div>
            </div>
          </div>

          {/* Sleek Balance Banner */}
          <div className="bg-slate-950/40 backdrop-blur-xl/40 backdrop-blur-md border border-slate-800/80 rounded-2xl p-3.5 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-indigo-400" />
              <span className="text-xxs font-semibold text-slate-400 uppercase tracking-wider">Số dư khả dụng</span>
            </div>
            <div className="text-sm md:text-base font-bold text-white font-mono">
              {balance.toLocaleString('vi-VN')} <span className="text-xs font-sans text-indigo-300">đ</span>
            </div>
          </div>

          {/* Dynamic Nami Financial Insight */}
          <motion.div
            layout
            className={`border rounded-2xl p-4 flex gap-3.5 items-start relative overflow-hidden transition-all ${
              insight.type === 'warning'
                ? 'bg-rose-500/5 border-rose-500/20'
                : insight.type === 'positive'
                ? 'bg-emerald-500/5 border-emerald-500/20'
                : 'bg-indigo-500/5 border-indigo-500/20'
            }`}
          >
            <div className="p-2 rounded-xl bg-slate-900/40 backdrop-blur-xl border border-slate-800 shrink-0">
              <Sparkles className={`w-4 h-4 ${
                insight.type === 'warning' ? 'text-rose-400' : insight.type === 'positive' ? 'text-emerald-400' : 'text-indigo-400'
              }`} />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white mb-1 flex items-center gap-1.5">
                {insight.title}
              </h4>
              <p className="text-xxs text-slate-300 leading-relaxed">{insight.desc}</p>
            </div>
          </motion.div>
        </>
      )}

      {/* Charts Section */}
      {(activeSection === 'all' || activeSection === 'stats') && (
        <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <PieIcon className="w-4 h-4 text-indigo-400" /> Thống Kê Phân Tích
            </h4>
          </div>

          {transactions.length === 0 ? (
            <div className="text-center py-10">
              <AlertCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-500">Chưa có giao dịch nào để lập biểu đồ thống kê.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Pie Chart */}
              <div className="bg-slate-950/40 backdrop-blur-xl/40 rounded-2xl p-3 border border-slate-850 h-56 flex flex-col justify-between">
                <span className="text-[10px] font-semibold text-slate-400 block mb-1">Cơ cấu chi tiêu</span>
                {pieData.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xxs text-slate-600">Chưa ghi nhận chi tiêu</div>
                ) : (
                  <div className="flex-1 min-h-[140px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={55}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name as TransactionCategory] || '#8884d8'} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                          itemStyle={{ color: '#fff' }}
                          formatter={(value: any) => `${value.toLocaleString('vi-VN')}đ`}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {/* Pie Legends */}
                <div className="flex gap-2 flex-wrap max-h-12 overflow-y-auto mt-2">
                  {pieData.map((d, i) => (
                    <div key={i} className="flex items-center gap-1 text-[8px] font-medium text-slate-400">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[d.name as TransactionCategory] }} />
                      <span className="truncate max-w-[50px]">{d.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bar Chart */}
              <div className="bg-slate-950/40 backdrop-blur-xl/40 rounded-2xl p-3 border border-slate-850 h-56 flex flex-col justify-between">
                <span className="text-[10px] font-semibold text-slate-400 block mb-1">Dòng tiền Thu vs Chi</span>
                <div className="flex-1 min-h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 9 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                        itemStyle={{ color: '#fff' }}
                        formatter={(value: any) => `${value.toLocaleString('vi-VN')}đ`}
                      />
                      <Legend wrapperStyle={{ fontSize: '9px', color: '#94a3b8' }} />
                      <Bar dataKey="Thu nhập" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Chi tiêu" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Savings Goals Widget */}
      {(activeSection === 'all' || activeSection === 'goals') && (
        <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <PiggyBank className="w-4 h-4 text-pink-400" /> Kế Hoạch Tiết Kiệm & Đầu Tư
            </h4>
            <button
              onClick={() => setShowAddGoal(!showAddGoal)}
              className="p-1 rounded bg-slate-850 hover:bg-slate-800 border border-slate-850 hover:border-slate-700 text-indigo-400 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Add Goal Panel */}
          <AnimatePresence>
            {showAddGoal && (
              <motion.form
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                onSubmit={handleAddGoalSubmit}
                className="bg-slate-950/40 backdrop-blur-xl/50 rounded-2xl p-4 border border-slate-800 space-y-3 overflow-hidden text-xs"
              >
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Tên mục tiêu tích lũy</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Quỹ Khẩn Cấp, Mua Laptop..."
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Loại quỹ</label>
                    <select
                      value={goalCategory}
                      onChange={(e) => setGoalCategory(e.target.value as GoalCategory)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-white focus:outline-none"
                    >
                      <option value="savings">Tiết kiệm</option>
                      <option value="investment">Đầu tư</option>
                      <option value="emergency">Khẩn cấp</option>
                      <option value="debt">Trả nợ</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Số tiền mục tiêu (đ)</label>
                    <input
                      type="text"
                      placeholder="Số tiền (VD: 25tr, 1 tỷ)"
                      value={goalTarget}
                      onChange={(e) => {
                        const { rawText, displayText } = handleAmountTyping(e.target.value, goalTarget, goalTargetRaw);
                        setGoalTarget(displayText);
                        setGoalTargetRaw(rawText);
                      }}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddGoal(false)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-3.5 py-1.5 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-3.5 py-1.5 rounded-lg"
                  >
                    Tạo mục tiêu
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {goals.length === 0 ? (
            <div className="text-center py-6 text-xxs text-slate-500">Chưa có kế hoạch tiết kiệm nào được tạo.</div>
          ) : (
            <div className="space-y-4">
              {goals.map((g) => {
                const progress = Math.min((g.currentAmount / g.targetAmount) * 100, 100);
                const isCompleted = g.currentAmount >= g.targetAmount;

                return (
                  <div key={g.id} className="bg-slate-950/40 backdrop-blur-xl/40 border border-slate-850 rounded-2xl p-4 space-y-3 relative overflow-hidden">
                    {isCompleted && (
                      <div className="absolute -top-3 -right-3 w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20 rotate-12">
                        <Award className="w-7 h-7 text-emerald-400" />
                      </div>
                    )}

                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-pink-500/10 text-pink-300 uppercase">
                          {g.category === 'savings'
                            ? 'Tiết kiệm'
                            : g.category === 'investment'
                            ? 'Đầu tư'
                            : g.category === 'emergency'
                            ? 'Quỹ Khẩn cấp'
                            : 'Trả nợ'}
                        </span>
                        <h5 className="text-xs font-bold text-white mt-1">{g.name}</h5>
                      </div>
                      <button
                        onClick={() => onDeleteGoal(g.id)}
                        className="text-slate-600 hover:text-rose-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Progress details */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xxs text-slate-400 font-mono">
                        <span>Đã góp: {g.currentAmount.toLocaleString('vi-VN')}đ</span>
                        <span>Mục tiêu: {g.targetAmount.toLocaleString('vi-VN')}đ</span>
                      </div>
                      {/* Progress track */}
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.8 }}
                          className={`h-full rounded-full ${
                            isCompleted
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              : 'bg-gradient-to-r from-pink-500 to-indigo-500'
                          }`}
                        />
                      </div>
                      <div className="flex justify-between items-center text-xxs">
                        <span className={`font-semibold ${isCompleted ? 'text-emerald-400' : 'text-pink-400'}`}>
                          Tiến trình: {progress.toFixed(0)}%
                        </span>
                        {isCompleted && (
                          <span className="text-emerald-400 font-semibold flex items-center gap-0.5">
                            <Check className="w-3.5 h-3.5" /> Hoàn thành kế hoạch!
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick contribute button */}
                    {!isCompleted && (
                      <div>
                        {contribGoalId === g.id ? (
                          <div className="flex gap-2 items-center mt-2 pt-2 border-t border-slate-850">
                            <input
                              type="text"
                              placeholder="Góp tiền (VD: 50k, 1.2tr)"
                              value={contribAmount}
                              onChange={(e) => {
                                const { rawText, displayText } = handleAmountTyping(e.target.value, contribAmount, contribAmountRaw);
                                setContribAmount(displayText);
                                setContribAmountRaw(rawText);
                              }}
                              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1 text-xxs text-white font-mono focus:outline-none focus:border-pink-500 flex-1"
                            />
                            <button
                              onClick={() => handleContribSubmit(g.id)}
                              className="bg-pink-600 hover:bg-pink-500 text-white font-semibold text-xxs px-3 py-1.5 rounded-lg cursor-pointer"
                            >
                              Xác nhận
                            </button>
                            <button
                              onClick={() => setContribGoalId(null)}
                              className="bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white font-semibold text-xxs px-2.5 py-1.5 rounded-lg"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setContribGoalId(g.id)}
                            className="w-full mt-2 bg-slate-850 hover:bg-slate-800 hover:border-slate-700 text-slate-300 border border-slate-850 rounded-xl py-1.5 text-xxs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" /> Tích lũy thêm
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Manual Transactions list */}
      {(activeSection === 'all' || activeSection === 'wallet') && (
        <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Flag className="w-4 h-4 text-indigo-400" /> Nhật Ký Ví Tiền
            </h4>
            <button
              onClick={() => setShowAddTx(!showAddTx)}
              className="p-1 rounded bg-slate-850 hover:bg-slate-800 border border-slate-850 hover:border-slate-700 text-indigo-400 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Add Transaction Panel */}
          <AnimatePresence>
            {showAddTx && (
              <motion.form
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                onSubmit={handleAddTxSubmit}
                className="bg-slate-950/40 backdrop-blur-xl/50 rounded-2xl p-4 border border-slate-800 space-y-3 overflow-hidden text-xs"
              >
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTxType('expense')}
                    className={`flex-1 py-1.5 rounded-lg font-semibold text-center cursor-pointer transition-colors ${
                      txType === 'expense' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    Khoản chi
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType('income')}
                    className={`flex-1 py-1.5 rounded-lg font-semibold text-center cursor-pointer transition-colors ${
                      txType === 'income' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    Thu nhập
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Danh mục</label>
                    <select
                      value={txCategory}
                      onChange={(e) => setTxCategory(e.target.value as TransactionCategory)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-white focus:outline-none"
                    >
                      <option value="Food & Drink">Ăn uống</option>
                      <option value="Salary">Lương/Thu nhập</option>
                      <option value="Bills">Hóa đơn</option>
                      <option value="Shopping">Mua sắm</option>
                      <option value="Entertainment">Giải trí</option>
                      <option value="Transportation">Di chuyển</option>
                      <option value="Utilities">Điện nước</option>
                      <option value="Savings & Investment">Tiết kiệm/Đầu tư</option>
                      <option value="Others">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Số tiền (đ)</label>
                    <input
                      type="text"
                      placeholder="Số tiền (VD: 50k, 1500, 2tr)"
                      value={txAmount}
                      onChange={(e) => {
                        const { rawText, displayText } = handleAmountTyping(e.target.value, txAmount, txAmountRaw);
                        setTxAmount(displayText);
                        setTxAmountRaw(rawText);
                      }}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Mô tả chi tiết</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Cafe Highlands, Đi siêu thị Co.op..."
                    value={txDesc}
                    onChange={(e) => setTxDesc(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddTx(false)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-3.5 py-1.5 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-3.5 py-1.5 rounded-lg"
                  >
                    Thêm giao dịch
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Transactions log list */}
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {transactions.length === 0 ? (
              <div className="text-center py-6 text-xxs text-slate-500">Chưa có giao dịch chi tiêu/thu nhập nào.</div>
            ) : (
              transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="bg-slate-950/40 backdrop-blur-xl/40 border border-slate-850 hover:border-slate-800 rounded-2xl p-3 flex items-center justify-between group transition-all text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: `${CATEGORY_COLORS[tx.category]}15`,
                        borderColor: `${CATEGORY_COLORS[tx.category]}30`,
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[tx.category] }}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white truncate max-w-[120px]">{tx.description}</span>
                        {tx.isAutoParsed && (
                          <span className="text-[8px] bg-indigo-500/20 text-indigo-300 font-bold px-1.5 py-0.2 rounded-full flex items-center gap-0.5">
                            <Sparkles className="w-2 h-2" /> AI Auto
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] text-slate-500 block font-mono">
                        {tx.category} • {new Date(tx.date).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono font-bold ${
                        tx.type === 'income' ? 'text-emerald-400' : 'text-slate-300'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {tx.amount.toLocaleString('vi-VN')}đ
                    </span>
                    <button
                      onClick={() => onDeleteTransaction(tx.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-500 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
