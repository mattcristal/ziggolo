/**
 * Emulated Bosch BME280 Temperature, Humidity & Barometric Pressure Sensor (STEMMA QT)
 * Supports I2C addresses 0x76 (SDO low, default) and 0x77 (SDO high).
 * Implements real register map (0xD0 chip ID = 0x60, 0x88..0xA1 & 0xE1..0xE7 calibration,
 * 0xF2 ctrl_hum, 0xF4 ctrl_meas, 0xF5 config, 0xF7..0xFE burst measurement registers).
 */
export interface BME280Calibration {
  dig_T1: number;
  dig_T2: number;
  dig_T3: number;
  dig_P1: number;
  dig_P2: number;
  dig_P3: number;
  dig_P4: number;
  dig_P5: number;
  dig_P6: number;
  dig_P7: number;
  dig_P8: number;
  dig_P9: number;
  dig_H1: number;
  dig_H2: number;
  dig_H3: number;
  dig_H4: number;
  dig_H5: number;
  dig_H6: number;
}

export const DEFAULT_BME280_CAL: BME280Calibration = {
  dig_T1: 27504,
  dig_T2: 26435,
  dig_T3: -1000,
  dig_P1: 36477,
  dig_P2: -10685,
  dig_P3: 3024,
  dig_P4: 2855,
  dig_P5: 140,
  dig_P6: -7,
  dig_P7: 15500,
  dig_P8: -14600,
  dig_P9: 6000,
  dig_H1: 75,
  dig_H2: 370,
  dig_H3: 0,
  dig_H4: 300,
  dig_H5: 50,
  dig_H6: 30,
};

export interface BME280Reading {
  tempC: number;
  pressHpa: number;
  humPct: number;
}

export class BME280Emulator {
  public address: number = 0x76;
  public ctrlHum: number = 0x00;
  public ctrlMeas: number = 0x00;
  public config: number = 0x00;
  private regPointer: number = 0x00;
  public readonly cal: BME280Calibration = { ...DEFAULT_BME280_CAL };

  public reset(): void {
    this.ctrlHum = 0x00;
    this.ctrlMeas = 0x00;
    this.config = 0x00;
    this.regPointer = 0x00;
  }

  public write(bytes: number[]): boolean {
    if (bytes.length === 0) return true;
    this.regPointer = bytes[0] & 0xff;
    // Pairs of [reg, val]
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      const reg = bytes[i] & 0xff;
      const val = bytes[i + 1] & 0xff;
      if (reg === 0xe0 && val === 0xb6) {
        this.reset();
      } else if (reg === 0xf2) {
        this.ctrlHum = val;
      } else if (reg === 0xf4) {
        this.ctrlMeas = val;
      } else if (reg === 0xf5) {
        this.config = val;
      }
      this.regPointer = reg;
    }
    return true;
  }

  public read(length: number, env: BME280Reading): number[] {
    const out: number[] = [];
    let burst: number[] | null = null;

    for (let i = 0; i < length; i++) {
      const reg = (this.regPointer + i) & 0xff;
      if (reg === 0xd0) {
        out.push(0x60); // BME280 Chip ID
      } else if (reg === 0xf2) {
        out.push(this.ctrlHum);
      } else if (reg === 0xf3) {
        out.push(0x00); // status: ready
      } else if (reg === 0xf4) {
        out.push(this.ctrlMeas);
      } else if (reg === 0xf5) {
        out.push(this.config);
      } else if (reg >= 0xf7 && reg <= 0xfe) {
        if (burst === null) {
          burst = this.encodeMeasurementRegisters(env);
        }
        out.push(burst[reg - 0xf7]);
      } else {
        out.push(this.readCalibrationByte(reg));
      }
    }
    return out;
  }

  private readCalibrationByte(reg: number): number {
    const c = this.cal;
    // Signed 12-bit H4/H5 bit-packing per Bosch BME280 datasheet Table 16:
    // 0xE4 = H4[11:4], 0xE5[3:0] = H4[3:0], 0xE5[7:4] = H5[3:0], 0xE6 = H5[11:4]
    const h4u = c.dig_H4 & 0xfff;
    const h5u = c.dig_H5 & 0xfff;
    const map: Record<number, number> = {
      0x88: c.dig_T1 & 0xff,
      0x89: (c.dig_T1 >> 8) & 0xff,
      0x8a: c.dig_T2 & 0xff,
      0x8b: (c.dig_T2 >> 8) & 0xff,
      0x8c: c.dig_T3 & 0xff,
      0x8d: (c.dig_T3 >> 8) & 0xff,
      0x8e: c.dig_P1 & 0xff,
      0x8f: (c.dig_P1 >> 8) & 0xff,
      0x90: c.dig_P2 & 0xff,
      0x91: (c.dig_P2 >> 8) & 0xff,
      0x92: c.dig_P3 & 0xff,
      0x93: (c.dig_P3 >> 8) & 0xff,
      0x94: c.dig_P4 & 0xff,
      0x95: (c.dig_P4 >> 8) & 0xff,
      0x96: c.dig_P5 & 0xff,
      0x97: (c.dig_P5 >> 8) & 0xff,
      0x98: c.dig_P6 & 0xff,
      0x99: (c.dig_P6 >> 8) & 0xff,
      0x9a: c.dig_P7 & 0xff,
      0x9b: (c.dig_P7 >> 8) & 0xff,
      0x9c: c.dig_P8 & 0xff,
      0x9d: (c.dig_P8 >> 8) & 0xff,
      0x9e: c.dig_P9 & 0xff,
      0x9f: (c.dig_P9 >> 8) & 0xff,
      0xa1: c.dig_H1 & 0xff,
      0xe1: c.dig_H2 & 0xff,
      0xe2: (c.dig_H2 >> 8) & 0xff,
      0xe3: c.dig_H3 & 0xff,
      0xe4: (h4u >> 4) & 0xff,
      0xe5: ((h5u & 0x0f) << 4) | (h4u & 0x0f),
      0xe6: (h5u >> 4) & 0xff,
      0xe7: c.dig_H6 & 0xff,
    };
    return map[reg] ?? 0x00;
  }

  /**
   * Encodes physical temperature/pressure/humidity into authentic 8-byte BME280 burst format
   * (0xF7..0xFE: press_msb, press_lsb, press_xlsb, temp_msb, temp_lsb, temp_xlsb, hum_msb, hum_lsb)
   * using inverse Bosch datasheet equations so forward compensation yields exact readings.
   */
  private encodeMeasurementRegisters(env: BME280Reading): number[] {
    const t = Math.max(-40, Math.min(85, env.tempC));
    const p = Math.max(300, Math.min(1100, env.pressHpa));
    const h = Math.max(0, Math.min(100, env.humPct));

    // Solve 20-bit temperature, 20-bit pressure, and 16-bit humidity ADC counts against Bosch formulas
    const adcT = this.solveAdcT(t);
    const { tFine } = BME280Emulator.compensateTemperature(adcT, this.cal);
    const adcP = this.solveAdcP(p, tFine);
    const adcH = this.solveAdcH(h, tFine);

    return [
      (adcP >> 12) & 0xff,
      (adcP >> 4) & 0xff,
      (adcP << 4) & 0xf0,
      (adcT >> 12) & 0xff,
      (adcT >> 4) & 0xff,
      (adcT << 4) & 0xf0,
      (adcH >> 8) & 0xff,
      adcH & 0xff,
    ];
  }

  private solveAdcT(targetTempC: number): number {
    let low = 0x10000;
    let high = 0xeffff;
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) >> 1;
      const { tempC } = BME280Emulator.compensateTemperature(mid, this.cal);
      if (tempC < targetTempC) {
        low = mid;
      } else {
        high = mid;
      }
    }
    return (low + high) >> 1;
  }

  private solveAdcP(targetHpa: number, tFine: number): number {
    let low = 0x10000;
    let high = 0xeffff;
    // Pressure decreases as adcP increases in Bosch formula
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) >> 1;
      const p = BME280Emulator.compensatePressure(mid, tFine, this.cal);
      if (p > targetHpa) {
        low = mid;
      } else {
        high = mid;
      }
    }
    return (low + high) >> 1;
  }

  private solveAdcH(targetHum: number, tFine: number): number {
    let low = 0x0000;
    let high = 0xffff;
    for (let i = 0; i < 16; i++) {
      const mid = (low + high) >> 1;
      const h = BME280Emulator.compensateHumidity(mid, tFine, this.cal);
      if (h < targetHum) {
        low = mid;
      } else {
        high = mid;
      }
    }
    return (low + high) >> 1;
  }

  public static compensateTemperature(
    adcT: number,
    cal: BME280Calibration = DEFAULT_BME280_CAL
  ): { tempC: number; tFine: number } {
    const var1 = (adcT / 16384.0 - cal.dig_T1 / 1024.0) * cal.dig_T2;
    const var2 =
      (adcT / 131072.0 - cal.dig_T1 / 8192.0) *
      (adcT / 131072.0 - cal.dig_T1 / 8192.0) *
      cal.dig_T3;
    const tFine = var1 + var2;
    return { tempC: tFine / 5120.0, tFine };
  }

  public static compensatePressure(
    adcP: number,
    tFine: number,
    cal: BME280Calibration = DEFAULT_BME280_CAL
  ): number {
    let var1 = tFine / 2.0 - 64000.0;
    let var2 = (var1 * var1 * cal.dig_P6) / 32768.0;
    var2 = var2 + var1 * cal.dig_P5 * 2.0;
    var2 = var2 / 4.0 + cal.dig_P4 * 65536.0;
    var1 =
      ((cal.dig_P3 * var1 * var1) / 524288.0 + cal.dig_P2 * var1) / 524288.0;
    var1 = (1.0 + var1 / 32768.0) * cal.dig_P1;
    if (var1 === 0) return 0;
    let p = 1048576.0 - adcP;
    p = ((p - var2 / 4096.0) * 6250.0) / var1;
    var1 = (cal.dig_P9 * p * p) / 2147483648.0;
    var2 = (p * cal.dig_P8) / 32768.0;
    p = p + (var1 + var2 + cal.dig_P7) / 16.0;
    return p / 100.0; // Pa -> hPa
  }

  public static compensateHumidity(
    adcH: number,
    tFine: number,
    cal: BME280Calibration = DEFAULT_BME280_CAL
  ): number {
    let h = tFine - 76800.0;
    h =
      (adcH - (cal.dig_H4 * 64.0 + (cal.dig_H5 / 16384.0) * h)) *
      ((cal.dig_H2 / 65536.0) *
        (1.0 +
          (cal.dig_H6 / 67108864.0) *
            h *
            (1.0 + (cal.dig_H3 / 67108864.0) * h)));
    h = h * (1.0 - (cal.dig_H1 * h) / 524288.0);
    return Math.max(0, Math.min(100, h));
  }

  public static decodeBurst(
    bytes: number[],
    cal: BME280Calibration = DEFAULT_BME280_CAL
  ): BME280Reading {
    const adcP =
      ((bytes[0] & 0xff) << 12) |
      ((bytes[1] & 0xff) << 4) |
      ((bytes[2] & 0xff) >> 4);
    const adcT =
      ((bytes[3] & 0xff) << 12) |
      ((bytes[4] & 0xff) << 4) |
      ((bytes[5] & 0xff) >> 4);
    const adcH = ((bytes[6] & 0xff) << 8) | (bytes[7] & 0xff);

    const { tempC, tFine } = BME280Emulator.compensateTemperature(adcT, cal);
    const pressHpa = BME280Emulator.compensatePressure(adcP, tFine, cal);
    const humPct = BME280Emulator.compensateHumidity(adcH, tFine, cal);

    return {
      tempC: Number(tempC.toFixed(2)),
      pressHpa: Number(pressHpa.toFixed(2)),
      humPct: Number(humPct.toFixed(1)),
    };
  }
}
