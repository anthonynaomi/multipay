import { useMultipay } from '../context/MultipayContext';

export function useThemeClasses() {
  const { theme } = useMultipay();
  const isDark = theme === 'dark';

  return {
    isDark,
    pageBg: isDark ? 'bg-[#101D2B] text-white' : 'bg-[#F3F5F7] text-[#172638]',
    cardBg: isDark
      ? 'bg-[#1C2C3C] border-[#304052] text-white'
      : 'bg-white border-[#E5E9EF] text-[#172638]',
    subtleBg: isDark ? 'bg-[#101D2B]/70 border-[#304052]' : 'bg-[#F3F5F7]/80 border-[#E5E9EF]',
    textPrimary: isDark ? 'text-white' : 'text-[#172638]',
    textSecondary: isDark ? 'text-[#AAB7C5]' : 'text-[#667085]',
    border: isDark ? 'border-[#304052]' : 'border-[#E5E9EF]',
    input: isDark
      ? 'bg-[#101D2B] border-[#304052] text-white placeholder-[#AAB7C5]/60 focus:border-[#FF713B]'
      : 'bg-white border-[#E5E9EF] text-[#172638] placeholder-[#667085]/70 focus:border-[#FF713B]',
    tableHover: isDark ? 'hover:bg-[#101D2B]/50' : 'hover:bg-[#FFF4EF]/40',
  };
}
