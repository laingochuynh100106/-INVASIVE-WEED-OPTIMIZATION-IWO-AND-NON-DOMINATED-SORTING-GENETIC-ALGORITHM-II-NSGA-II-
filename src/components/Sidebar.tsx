import React from 'react';
import {
  BarChart3,
  BookOpen,
  FileText,
  History,
  Home,
  Play,
  Sliders,
  X,
} from 'lucide-react';
import { NavigationTab } from '../types/optimization';

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  historyCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavigationTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'intro', label: 'Giới thiệu thuật toán', icon: BookOpen },
  { id: 'problem', label: 'Thiết lập bài toán', icon: Sliders },
  { id: 'runner', label: 'Chạy thuật toán', icon: Play },
  { id: 'comparison', label: 'So sánh kết quả', icon: BarChart3 },
  { id: 'history', label: 'Lịch sử thử nghiệm', icon: History },
  { id: 'report', label: 'Báo cáo', icon: FileText },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  historyCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const handlePick = (id: NavigationTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar-navy fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/70 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Thanh điều hướng chính"
      >
        {/* Logo ứng dụng */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div>
            <div className="text-lg font-extrabold tracking-tight text-white">
              IWO vs NSGA-II
            </div>
            <div className="mt-0.5 text-xs font-medium text-blue-200">
              Tối ưu đa mục tiêu
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Đóng menu điều hướng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Danh sách mục điều hướng */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'history' && historyCount > 0 && (
                  <span className="font-mono text-xs text-blue-200 tabular-nums">
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-5 py-4 text-xs text-slate-300">
          <div className="font-medium text-slate-100">Đồ án Tối ưu hóa</div>
          <div className="mt-1 text-slate-400">Mô phỏng trực tiếp · Web Worker</div>
        </div>
      </aside>
    </>
  );
};
