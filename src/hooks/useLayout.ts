import { useWindowDimensions } from 'react-native';

export type Breakpoint = 'compact' | 'medium' | 'expanded';

export interface LayoutInfo {
  width: number;
  height: number;
  breakpoint: Breakpoint;
  /** Layar cukup lebar untuk tampilan dua kolom (tablet, foldable, landscape). */
  isWide: boolean;
  /** Tinggi sangat pendek (HP landscape): modal perlu bisa di-scroll. */
  isShort: boolean;
  /** Padding horizontal konten. */
  gutter: number;
  /** Lebar maksimum konten agar tidak melebar di layar ultra-wide. */
  maxContentWidth: number;
  chartSize: number;
}

/**
 * Semua keputusan layout berbasis LEBAR/TINGGI jendela, bukan jenis perangkat
 * ataupun orientasi, sehingga otomatis benar di HP, lipat, tablet, mode
 * split-screen, dan layar rasio apa pun.
 */
export function useLayout(): LayoutInfo {
  const { width, height } = useWindowDimensions();

  const breakpoint: Breakpoint =
    width >= 960 ? 'expanded' : width >= 600 ? 'medium' : 'compact';
  const isWide = width >= 720;

  return {
    width,
    height,
    breakpoint,
    isWide,
    isShort: height < 520,
    gutter: breakpoint === 'compact' ? 16 : 24,
    maxContentWidth: 1200,
    chartSize: breakpoint === 'expanded' ? 160 : breakpoint === 'medium' ? 140 : 120,
  };
}
