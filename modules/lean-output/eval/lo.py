"""Inside `unshare -n`: switch the loopback network on, then run the command."""
import fcntl, os, socket, struct, sys
s = socket.socket(); fcntl.ioctl(s, 0x8914, struct.pack("16sh", b"lo", 0x1 | 0x40)); s.close()  # SIOCSIFFLAGS, IFF_UP | IFF_RUNNING
os.execvp(sys.argv[1], sys.argv[1:])
