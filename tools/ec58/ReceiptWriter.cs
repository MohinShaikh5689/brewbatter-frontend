using System;
using System.IO;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

public class ReceiptWriter {
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern SafeFileHandle CreateFile(string path, uint access, uint share, IntPtr security,
        uint disposition, uint flags, IntPtr template);

    public static int Main() {
        string text = Console.In.ReadToEnd();
        if (text.Length == 0 || text.Length > 32000) return 2;
        foreach (char c in text) {
            if (c != '\n' && (c < 32 || c > 126)) return 2;
        }
        const string device = @"\\?\USB#VID_0456&PID_0808#Printer#{28d78fad-5a12-11d1-ae5b-0000f803a8c2}";
        using (var handle = CreateFile(device, 0x40000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero)) {
            if (handle.IsInvalid) return 3;
            using (var stream = new FileStream(handle, FileAccess.Write)) {
                // Use the smaller ESC/POS font for the centered tagline only.
                text = text.Replace("[[BREW_TAGLINE]]\n",
                    "\u001ba\u0001\u001bM\u0001Coffee - Shakes - Bites - Desserts\n\u001bM\0\u001ba\0");
                var bytes = System.Text.Encoding.ASCII.GetBytes("\u001b@" + text + "\n\n\n\n\n");
                const string marker = "\n[[BREW_GOOGLE_QR]]\n";
                string payload = System.Text.Encoding.ASCII.GetString(bytes);
                int index = payload.IndexOf(marker, StringComparison.Ordinal);
                if (index < 0) {
                    stream.Write(bytes, 0, bytes.Length);
                } else {
                    var qr = File.ReadAllBytes(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "google-review.bin"));
                    stream.Write(bytes, 0, index + 1);
                    stream.Write(qr, 0, qr.Length);
                    int tail = index + marker.Length - 1;
                    stream.Write(bytes, tail, bytes.Length - tail);
                }
            }
        }
        return 0;
    }
}
