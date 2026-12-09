import React, { useState } from 'react';
import { Menu } from 'lucide-react';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  activeProblemName: string;
}

const BANNER_IMAGE_SRC = '/src/assets/images/header_tech_network_1796838624396.jpg';

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  activeProblemName,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <header className="banner-tech no-print relative border-b border-blue-900/30 text-white">
      {!imgFailed && (
        <img
          src={BANNER_IMAGE_SRC}
          alt="Họa tiết mạng lưới dữ liệu công nghệ tối ưu hóa"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0B1E3C]/90 via-[#123A78]/82 to-[#1D4ED8]/75"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="mt-1 rounded-lg bg-white/10 p-2 text-white hover:bg-white/20 lg:hidden"
            aria-label="Mở menu điều hướng"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-2xl text-balance">
              TÌM HIỂU VÀ SO SÁNH HAI THUẬT TOÁN TỐI ƯU
            </h1>
            <p className="mt-1 text-xs font-medium text-blue-100 sm:text-sm">
              Invasive Weed Optimization (IWO) và Non-Dominated Sorting Genetic Algorithm II (NSGA-II)
            </p>
          </div>
        </div>

        <div className="hidden md:block text-right shrink-0">
          <div className="text-xs font-medium text-blue-200">Bài toán đang chọn</div>
          <div className="mt-0.5 max-w-[260px] truncate text-sm font-semibold text-white">
            {activeProblemName}
          </div>
        </div>
      </div>
    </header>
  );
};
