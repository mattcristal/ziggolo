const microzig = @import("microzig");
const rp2xxx = microzig.hal;
const time = rp2xxx.time;
const usb = microzig.core.usb;

// Native RP2350 USB-CDC virtual COM port (appears as Web Serial device over USB-C)
const UsbDevice = rp2xxx.usb.Polled(.{});

var usb_device: UsbDevice = undefined;

var usb_controller: usb.DeviceController(.{
    .device_triple = .unspecified,
    .vendor = .{ .id = 0x239A, .str = "Ziggolo" }, // Adafruit VID
    .product = .{ .id = 0x8148, .str = "Feather RP2350 Sensor Hub" }, // Feather RP2350 HSTX PID
    .bcd_device = .v1_00,
    .serial = "ZIGGOLO-0001",
    .device_capabilities = UsbDevice.device_capabilities,
}, &.{usb.Configuration(
    .{ .attributes = .{ .self_powered = false }, .max_current_ma = 250 },
    .{
        .serial = usb.drivers.CDC{
            .itf_notifi_str = "Ziggolo CDC",
            .itf_data_str = "Ziggolo CDC Data",
        },
    },
)}) = .init;

pub fn writeAll(bytes: []const u8) void {
    usb_device.poll(&usb_controller);
    const drivers = usb_controller.drivers() orelse return;
    var tx = bytes;
    var retries: u32 = 0;
    while (tx.len > 0 and retries < 200) : (retries += 1) {
        tx = tx[drivers.serial.write(tx)..];
        usb_device.poll(&usb_controller);
        if (tx.len > 0) time.sleep_us(250);
    }
    retries = 0;
    while (!drivers.serial.flush() and retries < 200) : (retries += 1) {
        usb_device.poll(&usb_controller);
        time.sleep_us(250);
    }
}

pub fn serviceUntil(target_us: u64) void {
    while (time.get_time_since_boot().to_us() < target_us) {
        usb_device.poll(&usb_controller);
        time.sleep_us(500);
    }
}

pub fn init() void {
    usb_device = .init();
}
