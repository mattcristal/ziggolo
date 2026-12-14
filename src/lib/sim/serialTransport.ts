interface WebSerialPortLike {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  addEventListener?(type: 'disconnect', listener: EventListener): void;
  removeEventListener?(type: 'disconnect', listener: EventListener): void;
}

interface NavigatorWithSerial {
  serial?: {
    requestPort(): Promise<WebSerialPortLike>;
  };
}

export interface SerialTransportCallbacks {
  onConnected: () => void;
  onLine: (line: string) => void;
  onDisconnected: (reason?: string) => void;
}

export class WebSerialTransport {
  private port: WebSerialPortLike | null = null;
  private reader: ReadableStreamDefaultReader<string> | null = null;
  private readablePipeClosed: Promise<void> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private textEncoder = new TextEncoder();
  private aborting = false;
  private active = false;
  private closing: Promise<void> | null = null;
  private onPortDisconnect: EventListener | null = null;

  public static isSupported(): boolean {
    return typeof navigator !== 'undefined' &&
      typeof (navigator as unknown as NavigatorWithSerial).serial?.requestPort === 'function';
  }

  public get isConnected(): boolean {
    return this.active;
  }

  public async connect(callbacks: SerialTransportCallbacks): Promise<'connected' | 'cancelled' | 'error'> {
    if (!WebSerialTransport.isSupported()) {
      return 'error';
    }

    const navSerial = (navigator as unknown as NavigatorWithSerial).serial;
    if (!navSerial) return 'error';

    let port: WebSerialPortLike;
    try {
      port = await navSerial.requestPort();
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotFoundError' || name === 'AbortError') {
        return 'cancelled';
      }
      callbacks.onDisconnected(err instanceof Error ? err.message : 'Unable to select serial port');
      return 'error';
    }

    try {
      await port.open({ baudRate: 115200 });
      this.port = port;
      this.aborting = false;
      this.active = true;

      if (port.writable) {
        this.writer = port.writable.getWriter();
      }

      this.onPortDisconnect = () => void this.handleConnectionLoss(callbacks, 'Device unplugged');
      port.addEventListener?.('disconnect', this.onPortDisconnect);
      callbacks.onConnected();

      if (port.readable) {
        const textDecoder = new TextDecoderStream();
        this.readablePipeClosed = port.readable
          .pipeTo(textDecoder.writable as unknown as WritableStream<Uint8Array>)
          .catch(() => {});
        this.reader = textDecoder.readable.getReader();

        void this.readLoop(callbacks);
      }

      return 'connected';
    } catch (err: unknown) {
      await this.cleanupPort();
      callbacks.onDisconnected(err instanceof Error ? err.message : 'Failed to open serial port');
      return 'error';
    }
  }

  private async readLoop(callbacks: SerialTransportCallbacks): Promise<void> {
    let buffer = '';
    try {
      while (!this.aborting && this.reader) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (!value) continue;
        buffer += value;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (line) callbacks.onLine(line);
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Serial connection lost';
      await this.handleConnectionLoss(callbacks, message);
      return;
    }

    await this.handleConnectionLoss(callbacks, 'Serial stream closed');
  }

  private async handleConnectionLoss(callbacks: SerialTransportCallbacks, reason: string): Promise<void> {
    if (this.aborting) return;
    this.aborting = true;
    await this.cleanupPort();
    callbacks.onDisconnected(reason);
  }

  public async writeLine(line: string): Promise<boolean> {
    if (!this.active || !this.writer) return false;
    try {
      await this.writer.write(this.textEncoder.encode(`${line}\r\n`));
      return true;
    } catch {
      return false;
    }
  }

  public async disconnect(): Promise<void> {
    this.aborting = true;
    await this.cleanupPort();
  }

  private cleanupPort(): Promise<void> {
    this.closing ??= this.closePort().finally(() => {
      this.closing = null;
    });
    return this.closing;
  }

  private async closePort(): Promise<void> {
    this.active = false;

    if (this.onPortDisconnect) {
      this.port?.removeEventListener?.('disconnect', this.onPortDisconnect);
      this.onPortDisconnect = null;
    }

    const reader = this.reader;
    this.reader = null;
    if (reader) {
      try {
        await reader.cancel();
      } catch {
        // Ignore cancel errors
      }
      try {
        reader.releaseLock();
      } catch {
        // Ignore release errors
      }
    }

    // Wait for pipeTo to release the readable lock before closing the port
    const pipeClosed = this.readablePipeClosed;
    this.readablePipeClosed = null;
    if (pipeClosed) {
      await pipeClosed;
    }

    const writer = this.writer;
    this.writer = null;
    if (writer) {
      try {
        writer.releaseLock();
      } catch {
        // Ignore release errors
      }
    }

    const port = this.port;
    this.port = null;
    if (port) {
      try {
        await port.close();
      } catch {
        // Ignore close errors
      }
    }
  }
}
