// Bộ sinh số ngẫu nhiên có seed (Mulberry32) đảm bảo khả năng tái lập kết quả thực nghiệm

export class SeededRandom {
  private state: number;

  constructor(seed: number = 42) {
    // Chuẩn hóa seed thành số nguyên 32-bit không âm
    this.state = (Math.floor(seed) >>> 0) || 1;
  }

  /**
   * Trả về số thực ngẫu nhiên trong khoảng [0, 1)
   */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Trả về số thực trong khoảng [min, max)
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Trả về số nguyên trong khoảng [min, max]
   */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  /**
   * Sinh số ngẫu nhiên theo phân phối chuẩn N(mean, std^2) bằng biến đổi Box-Muller
   */
  nextGaussian(mean = 0, std = 1): number {
    let u1 = this.next();
    let u2 = this.next();
    if (u1 < 1e-12) u1 = 1e-12;
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * std;
  }
}
