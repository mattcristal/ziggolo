/**
 * Emulated Adafruit BH1750FVI Digital Ambient Light Sensor (STEMMA QT / Qwiic, ADA-4681)
 * Supports I2C addresses 0x23 (ADDR low, default) and 0x5C (ADDR high).
 */
export class BH1750Emulator {
  public address: number = 0x23;
  public poweredOn: boolean = false;
  public mode: number = 0x00; // 0x10 = Cont High-Res, 0x11 = Cont High-Res2, 0x13 = Cont Low-Res

  public reset(): void {
    this.poweredOn = false;
    this.mode = 0x00;
  }

  public write(bytes: number[]): boolean {
    if (bytes.length === 0) return true;
    for (const cmd of bytes) {
      switch (cmd) {
        case 0x00: // Power Down
          this.poweredOn = false;
          break;
        case 0x01: // Power On
          this.poweredOn = true;
          break;
        case 0x07: // Reset data register
          break;
        case 0x10: // Continuously H-Resolution Mode (1 lx)
        case 0x11: // Continuously H-Resolution Mode2 (0.5 lx)
        case 0x13: // Continuously L-Resolution Mode (4 lx)
        case 0x20: // One Time H-Resolution Mode
        case 0x21: // One Time H-Resolution Mode2
        case 0x23: // One Time L-Resolution Mode
          this.poweredOn = true;
          this.mode = cmd;
          break;
        default:
          break;
      }
    }
    return true;
  }

  public read(length: number, currentLux: number): number[] {
    if (!this.poweredOn || this.mode === 0x00) {
      return new Array(length).fill(0x00);
    }
    const clampedLux = Math.max(0, Math.min(65535, currentLux));
    const scale = this.mode === 0x11 || this.mode === 0x21 ? 2.4 : 1.2;
    const raw = Math.max(0, Math.min(0xffff, Math.round(clampedLux * scale)));
    const msb = (raw >> 8) & 0xff;
    const lsb = raw & 0xff;
    const result = [msb, lsb];
    return result.slice(0, length);
  }

  public static rawToLux(msb: number, lsb: number, highRes2 = false): number {
    const raw = ((msb & 0xff) << 8) | (lsb & 0xff);
    return Number((raw / (highRes2 ? 2.4 : 1.2)).toFixed(1));
  }
}
