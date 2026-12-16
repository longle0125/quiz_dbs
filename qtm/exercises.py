"""Single-function exercises with deterministic local input and expected results."""
EXERCISES = {}


def add(lesson, name, title, prompt, args, body, cases):
    head = f"def {name}({args}):\n"
    starter = head + "    # Viết phần xử lý ở đây\n    return None\n"
    solution = head + "\n".join("    " + s for s in body.splitlines()) + "\n"
    tests = [f"from solution import {name}\n"]
    for i, (inputs, expected) in enumerate(cases):
        inputs_text = ", ".join(map(repr, inputs))
        tests.append(f"def test_case_{i+1}():\n    assert {name}({inputs_text}) == {expected!r}\n")
    EXERCISES[name] = dict(
        lesson=lesson, cases=cases, item=dict(
            id="lab-"+name.replace("_","-"), type="code", title=title, language="python",
            prompt=prompt, starter=starter, tests="\n".join(tests), solution=solution))


add("fcaps","charge","Chia chi phí theo lưu lượng",
    "Tính chi phí của phòng dùng used MB trong tổng total MB, hóa đơn fee đồng. Làm tròn đến đồng bằng round. Trả 0 nếu total bằng 0.",
    "used, total, fee", """if total == 0:
    return 0
return round(used * fee / total)""", [([25,100,120000],30000),([0,0,100],0),([1,3,100],33),([45,90,200],100)])
add("root","root_bridge","Bầu gốc trong một VLAN",
    "Mỗi dòng là [priority, MAC viết thường chuẩn cùng độ dài, tên switch]. Trả tên switch có BID nhỏ nhất. Danh sách luôn có ít nhất một switch. So priority trước rồi so MAC.",
    "rows", """best = rows[0]
for r in rows:
    if r[0] < best[0] or (r[0] == best[0] and r[1] < best[1]):
        best = r
return best[2]""", [([[[32768,"00:01","A"],[4096,"ff:01","B"]]],"B"),([[[4096,"00:44","A"],[4096,"00:33","B"]]],"B"),([[[0,"ff:01","Z"]]],"Z")])
add("lacp","bundle","Kiểm tra cặp LACP",
    "mode_a và mode_b nhận 'active', 'passive' hoặc 'on'. Trả True nếu cả hai đầu nói LACP, có bên chủ động và hai tốc độ bằng nhau. Giả sử các tham số khác đều phù hợp.",
    "mode_a, mode_b, speed_a, speed_b", """modes = [mode_a, mode_b]
return speed_a == speed_b and 'on' not in modes and 'active' in modes""",
    [(["active","passive",1000,1000],True),(["on","active",1000,1000],False),(["passive","passive",100,100],False),(["active","active",100,1000],False),(["active","active",1000,1000],True)])
add("track","handoff","HSRP khi mất đường lên",
    "R1 vẫn phát Hello nhưng bị trừ decrement khi uplink mất. Trả 'R2' nếu R2 có preempt và priority cao hơn hẳn giá trị còn lại của R1, nếu không trả 'R1'.",
    "p1, p2, decrement, preempt", """if preempt and p2 > p1 - decrement:
    return 'R2'
return 'R1'""", [([110,100,20,True],"R2"),([110,100,10,True],"R1"),([110,100,30,False],"R1"),([150,100,25,True],"R1")])
add("subnet","prefix","Chọn prefix đủ host",
    "Trả prefix dài nhất cho LAN thường đủ n địa chỉ host, gồm cả gateway. n nằm trong khoảng 1 đến 65534. Không dùng /31, /32.",
    "n", """for h in range(2, 17):
    if 2 ** h - 2 >= n:
        return 32 - h""", [([50],26),([2],30),([62],26),([63],25),([1000],22),([65534],16)])
add("vlsm","overlap","Tìm phân bổ chồng nhau",
    "Một /24 được chia thành các đoạn [octet đầu, octet cuối] gồm cả hai biên. Đầu vào chưa sắp xếp. Trả True nếu có hai đoạn giao nhau, False nếu không.",
    "blocks", """seq = sorted(blocks)
for i in range(1, len(seq)):
    if seq[i][0] <= seq[i-1][1]:
        return True
return False""", [([[[128,191],[0,127],[160,175]]],True),([[[128,255],[0,127]]],False),([[]],False),([[[0,7],[7,11]]],True)])
add("vlan","allowed","Tìm VLAN qua được trunk",
    "Hai danh sách số nguyên không trùng trong từng danh sách mô tả allowed VLAN hai đầu. Trả danh sách VLAN có mặt cả hai bên, sắp tăng dần.",
    "a, b", """common = []
for v in a:
    if v in b:
        common.append(v)
return sorted(common)""", [([[10,20],[20,30]],[20]),([[30,10,40],[10,30]],[10,30]),([[],[1]],[]),([[5],[6]],[])])
add("counter","mbps","Đổi Counter32 sang Mb/s",
    "Tính tốc độ từ hai mẫu octet cách nhau seconds giây dương. Nếu mẫu sau nhỏ hơn thì giả sử chỉ quay một vòng 32 bit và không reset. Dùng 10**6 bít/Mb, làm tròn 3 chữ số.",
    "old, new, seconds", """delta = new - old
if delta < 0:
    delta += 2 ** 32
return round(delta * 8 / seconds / 1000000, 3)""", [([100000000,475000000,60],50.0),([4293967296,500000,2],6.0),([42,42,1],0.0),([0,1234567,3],3.292)])
add("alarm","alerts","Máy trạng thái cảnh báo",
    "Đầu kỳ bình thường. Tải ≥ 80 bật cảnh báo, tải ≤ 60 đặt lại. Trả danh sách chỉ số mẫu bắt đầu mỗi đợt cảnh báo, đếm từ 0.",
    "loads", """active = False
result = []
for i in range(len(loads)):
    if not active and loads[i] >= 80:
        result.append(i)
        active = True
    elif loads[i] <= 60:
        active = False
return result""", [([[75,82,79,83,65,59,81]],[1,6]),([[80,80,60,80]],[0,3]),([[]],[]),([[70,60]],[])])
add("flow","top_talker","Tổng hợp NetFlow theo nguồn",
    "Mỗi bản ghi [IP nguồn, số byte] đã được loại trùng. Trả IP có tổng byte lớn nhất. Nếu hòa, lấy IP đứng trước khi sắp xếp chuỗi. Rỗng thì trả chuỗi rỗng.",
    "flows", """total = {}
for ip, count in flows:
    total[ip] = total.get(ip, 0) + count
best = ''
for ip in sorted(total):
    if not best or total[ip] > total[best]:
        best = ip
return best""", [([[["10.0.0.1",80],["10.0.0.2",100],["10.0.0.1",50]]],"10.0.0.1"),([[]],""),([[["B",50],["A",50]]],"A"),([[["X",0]]],"X")])
add("tcp","next_ack","Tính ACK cho TCP",
    "Segment đến đúng thứ tự và chưa quay vòng số thứ tự. Trả ACK tiếp theo với seq, số byte dữ liệu size và hai biến bool syn, fin. Mỗi SYN hoặc FIN tiêu thụ một vị trí.",
    "seq, size, syn, fin", "return seq + size + int(syn) + int(fin)", [([100,0,True,False],101),([50,300,False,False],350),([80,9,False,True],90),([1,0,False,False],1)])
add("sla","budget","Ngân sách downtime",
    "Tính số phút còn lại trong kỳ days ngày theo tỷ lệ target %. Đã mất used phút. Nếu vượt, giữ kết quả âm để chỉ phần vượt. Làm tròn 2 chữ số.",
    "days, target, used", "return round(days * 1440 * (1 - target / 100) - used, 2)",
    [([30,99.9,21],22.2),([365,99.999,0],5.26),([30,99.99,10],-5.68),([1,100,0],0)])
add("wildcard","wildcard","Đổi subnet mask sang wildcard",
    "Đầu vào là subnet mask IPv4 hợp lệ dưới dạng chuỗi. Trả wildcard dạng chuỗi, không thêm khoảng trắng. Dùng split, int, str và join.",
    "mask", """parts = []
for x in mask.split('.'):
    parts.append(str(255 - int(x)))
return '.'.join(parts)""", [(["255.255.252.0"],"0.0.3.255"),(["255.255.255.255"],"0.0.0.0"),(["0.0.0.0"],"255.255.255.255"),(["255.255.255.224"],"0.0.0.31")])
add("python","online","Lọc cổng đang hoạt động",
    "rows là danh sách interface có name và có thể thiếu state. Trả danh sách tên có state bằng 'up', giữ nguyên thứ tự. Bỏ qua dòng thiếu state.",
    "rows", """names = []
for row in rows:
    if row.get('state') == 'up':
        names.append(row['name'])
return names""", [([[{"name":"Gi1","state":"up"},{"name":"Gi2","state":"down"},{"name":"Gi3"}]],["Gi1"]),([[]],[]),([[{"name":"B","state":"up"},{"name":"A","state":"up"}]],["B","A"])])
add("netmiko","parse_brief","Phân tích output Netmiko",
    "Đầu vào là chuỗi mô phỏng show ip interface brief gồm tiêu đề và các dòng cột cách nhau bởi khoảng trắng. Lấy tên cổng ở cột đầu nếu hai cột cuối cùng là up up. Bỏ dòng trống.",
    "output", """result = []
for line in output.splitlines():
    fields = line.split()
    if len(fields) >= 3 and fields[-2:] == ['up', 'up']:
        result.append(fields[0])
return result""", [(["Interface IP OK Method Status Protocol\nGi0/1 192.0.2.1 YES manual up up\nGi0/2 unassigned YES unset up down"],["Gi0/1"]),(["\nLo0 10.0.0.1 YES manual up up\n\nVlan1 unassigned YES unset administratively down down\nGi1/1 x YES auto up up"],["Lo0","Gi1/1"]),([""],[])])
add("ssot","drift","Tìm sai lệch so với SSOT",
    "Hai dict ánh xạ hostname sang phiên bản cấu hình. Trả danh sách tăng dần các thiết bị có trong planned nhưng thiếu trong running hoặc không đúng phiên bản. Bỏ qua host ngoài phạm vi planned.",
    "planned, running", """bad = []
for host in planned:
    if running.get(host) != planned[host]:
        bad.append(host)
return sorted(bad)""", [([{"R2":"v3","R1":"v1","R3":"v1"},{"R1":"v0","R3":"v1"}],["R1","R2"]),([{},{"Z":"v1"}],[]),([{"A":"v1"},{"A":"v1"}],[])])
add("ansible","missing_vlans","Lập kế hoạch lũy đẳng",
    "Trả các VLAN cần tạo, theo thứ tự xuất hiện trong desired, bỏ VLAN đã có trong active và không tạo trùng nếu đầu vào lặp. Lần chạy sau khi đã đạt đích phải trả danh sách rỗng.",
    "desired, active", """todo = []
for v in desired:
    if v not in active and v not in todo:
        todo.append(v)
return todo""", [([[10,20,20,30],[20]],[10,30]),([[11,11,2],[]],[11,2]),([[30,10],[10,30]],[]),([[],[]],[])])
add("json","inventory","Đọc JSON controller",
    "payload đã được parse sang dict. Khóa response có thể thiếu, nếu có thì là danh sách dict. Trả các managementIpAddress của thiết bị có role là ACCESS và có IP khác chuỗi rỗng theo thứ tự ban đầu.",
    "payload", """ips = []
for row in payload.get('response', []):
    if row.get('role') == 'ACCESS' and row.get('managementIpAddress'):
        ips.append(row['managementIpAddress'])
return ips""", [([{"response":[{"role":"ACCESS","managementIpAddress":"192.0.2.1"},{"role":"CORE","managementIpAddress":"192.0.2.2"}]}],["192.0.2.1"]),([{}],[]),([{"response":[{"role":"ACCESS"},{"role":"ACCESS","managementIpAddress":""}]}],[])])
