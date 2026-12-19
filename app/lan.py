"""Optional Wi-Fi listener. The default localhost process remains independent."""
import argparse
import ipaddress
import subprocess
import sys
import threading
from pathlib import Path

from server import Handler, Server

sys.path.insert(0,str(Path(__file__).resolve().parent/'.work'/'lan-lib'))

PRIVATE_RANGES = tuple(map(ipaddress.IPv4Network, ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')))


def wifi_address():
    script = """
    $ErrorActionPreference = 'Stop'
    $wifi = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' -and $_.MediaType -eq 'Native 802.11' }
    foreach ($adapter in $wifi) {
        Get-NetIPAddress -AddressFamily IPv4 -InterfaceIndex $adapter.ifIndex -AddressState Preferred |
            Where-Object { -not $_.SkipAsSource } |
            ForEach-Object { Write-Output "$($_.IPAddress)/$($_.PrefixLength)" }
    }
    """
    result = subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',script],
                            capture_output=True,timeout=20,creationflags=subprocess.CREATE_NO_WINDOW)
    choices=[row for row in result.stdout.decode('ascii','ignore').split() if not row.startswith('169.254.')]
    if result.returncode or len(choices)!=1:
        raise ValueError('Không xác định được một địa chỉ Wi-Fi.')
    return choices[0]


def private_interface(value):
    if '/' in value:
        try:
            iface=ipaddress.IPv4Interface(value)
            if (any(iface.network.subnet_of(net) for net in PRIVATE_RANGES)
                    and iface.network.prefixlen<=30
                    and iface.ip not in (iface.network.network_address,iface.network.broadcast_address)):
                return iface
        except ValueError:
            pass
    raise ValueError('Cần một địa chỉ IPv4 mạng riêng kèm độ dài tiền tố, ví dụ 192.168.1.52/24.')


class WifiServer(Server):
    def __init__(self,iface,port):
        self.iface=iface
        super().__init__((str(iface.ip),port),WifiHandler)

    def verify_request(self,request,client_address):
        return ipaddress.IPv4Address(client_address[0]) in self.iface.network


class WifiHandler(Handler):
    def valid(self):
        hosts=self.headers.get_all('Host',[])
        port=self.server.server_port
        return len(hosts)==1 and hosts[0].lower() in (
            f'{self.server.iface.ip}:{port}',f'{HOST}:{port}')

    def do_POST(self):
        if self.path=='/api/stop':
            return self.send_error(403)
        super().do_POST()


HOST='zstudy.local'
SERVICE='_http._tcp.local.'


def announce(iface,port):
    from zeroconf import IPVersion, ServiceInfo, Zeroconf
    info=ServiceInfo(SERVICE,'Zstudy.'+SERVICE,server=HOST+'.',port=port,
                     addresses=[iface.ip.packed],host_ttl=30,other_ttl=60)
    publisher=Zeroconf(interfaces=[str(iface.ip)],ip_version=IPVersion.V4Only)
    try:
        publisher.register_service(info)
    except BaseException:
        publisher.close()
        raise
    return publisher


class Sharing:
    """Only the current Wi-Fi address has a listener and an mDNS announcement."""
    def __init__(self,port):
        self.port=port
        self.server=self.publisher=self.worker=None

    def update(self,iface):
        if self.server and self.server.iface==iface:
            return
        self.close()
        if iface is None:
            print('Đang chờ Wi-Fi có địa chỉ IPv4 nội bộ…',flush=True)
            return
        self.server=WifiServer(iface,self.port)
        self.worker=threading.Thread(target=self.server.serve_forever,args=(.2,),daemon=True)
        self.worker.start()
        print(f'Địa chỉ IP dự phòng http://{iface.ip}:{self.port}/',flush=True)
        try:
            self.publisher=announce(iface,self.port)
        except Exception as exc:
            print(f'Không phát được tên mDNS ({exc}). Hãy dùng địa chỉ IP ở trên.',flush=True)
        else:
            print(f'Mở trên điện thoại cùng Wi-Fi http://{HOST}:{self.port}/',flush=True)
        print(f'Thiết bị trong {iface.network} có thể đọc học liệu.',flush=True)

    def close(self):
        if self.server:
            self.server.shutdown()
            self.server.server_close()
            self.worker.join(timeout=2)
            self.server=self.worker=None
        if self.publisher:
            try:
                self.publisher.unregister_all_services()
            except Exception as exc:
                print(f'Không gửi được thông báo rời mạng ({exc}).',flush=True)
            finally:
                self.publisher.close()
                self.publisher=None


def addresses():
    # Query the OS without launching PowerShell on each polling cycle.
    import ifaddr
    return frozenset((adapter.index,ip.ip,ip.network_prefix)
                     for adapter in ifaddr.get_adapters() for ip in adapter.ips if ip.is_IPv4)


class StopEvent:
    """Windows per-session stop signal. No network endpoint is needed to stop sharing."""
    def __init__(self,port):
        import ctypes
        from ctypes import wintypes as w
        dll=ctypes.WinDLL('kernel32',use_last_error=True)
        create=dll.CreateEventW
        create.argtypes=[w.LPVOID,w.BOOL,w.BOOL,w.LPCWSTR]
        create.restype=w.HANDLE
        dll.SetEvent.argtypes=[w.HANDLE]
        dll.CloseHandle.argtypes=[w.HANDLE]
        dll.WaitForSingleObject.argtypes=[w.HANDLE,w.DWORD]
        dll.WaitForSingleObject.restype=w.DWORD
        self.dll=dll
        self.handle=create(None,True,False,f'Local\\Zstudy-WiFi-{port}')
        error=ctypes.get_last_error()
        if not self.handle:
            raise ctypes.WinError(error)
        self.exists=error==183  # ERROR_ALREADY_EXISTS

    def stop(self):
        if not self.dll.SetEvent(self.handle):
            raise OSError('Không gửi được lệnh dừng.')
    def wait(self,milliseconds):
        return self.dll.WaitForSingleObject(self.handle,milliseconds)==0
    def close(self):
        self.dll.CloseHandle(self.handle)


def serve(port,stop):
    live=Sharing(port)
    previous=None
    waiting=False
    try:
        while not stop.wait(0):
            try:
                current=addresses()
                if current!=previous:
                    try:
                        iface=private_interface(wifi_address())
                    except ValueError:
                        iface=None
                    if iface or not waiting:
                        live.update(iface)
                    waiting=iface is None
                    previous=current if iface else None
            except (OSError,subprocess.TimeoutExpired) as exc:
                live.close()
                previous=None
                print(f'Chưa mở được Wi-Fi ({exc}). Đang thử lại…',flush=True)
            if stop.wait(4000 if previous is None else 2000):
                break
    except KeyboardInterrupt:
        pass
    finally:
        live.close()


def main():
    parser=argparse.ArgumentParser(description='Zstudy qua Wi-Fi nội bộ')
    parser.add_argument('--port',type=int,default=2013)
    parser.add_argument('--stop',action='store_true')
    args=parser.parse_args()
    if not 1<=args.port<=65535:
        parser.error('Cổng phải nằm trong khoảng 1–65535.')
    event=StopEvent(args.port)
    try:
        if args.stop:
            if event.exists:
                event.stop()
                print('Đã gửi lệnh dừng chia sẻ Zstudy.')
            else:
                print('Zstudy chưa chia sẻ qua Wi-Fi.')
            return
        if event.exists:
            print(f'Zstudy đang chạy tại http://{HOST}:{args.port}/')
            try:
                print(f'IP dự phòng http://{private_interface(wifi_address()).ip}:{args.port}/')
            except ValueError:
                pass
            return
        try:
            import ifaddr
        except ImportError:
            parser.error('Cần cài thư viện theo requirements-lan.txt. Xem README.md.')
        print('Zstudy tự theo dõi thay đổi Wi-Fi. Chỉ dùng trên Wi-Fi tin cậy.',flush=True)
        print('Dừng bằng Ctrl+C hoặc Stop-Zstudy-LAN.cmd.',flush=True)
        serve(args.port,event)
    finally:
        event.close()


if __name__=='__main__':
    main()
