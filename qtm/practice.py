"""Small, bounded interpreter for pure Python exercises. No eval/exec or object traversal."""
import ast
import math
import operator as op
from copy import deepcopy
from exercises import EXERCISES

OPS = {
    ast.Add:op.add, ast.Sub:op.sub, ast.Mult:op.mul, ast.Div:op.truediv,
    ast.FloorDiv:op.floordiv, ast.Mod:op.mod, ast.Pow:op.pow, ast.BitAnd:op.and_,
    ast.BitOr:op.or_, ast.BitXor:op.xor, ast.LShift:op.lshift, ast.RShift:op.rshift,
    ast.Eq:op.eq, ast.NotEq:op.ne, ast.Lt:op.lt, ast.LtE:op.le, ast.Gt:op.gt, ast.GtE:op.ge,
    ast.In:lambda a,b:a in b, ast.NotIn:lambda a,b:a not in b, ast.Is:op.is_, ast.IsNot:op.is_not,
    ast.Not:op.not_, ast.UAdd:op.pos, ast.USub:op.neg, ast.Invert:op.invert
}
FUNCTIONS = dict(len=len, int=int, float=float, str=str, abs=abs, round=round, min=min,
                 max=max, sum=sum, bool=bool, sorted=sorted, list=list, dict=dict,
                 tuple=tuple, all=all, any=any, range=range, enumerate=enumerate, zip=zip,
                 reversed=reversed, set=set, bin=bin, hex=hex)
METHODS = {str: ("split","splitlines","strip","lower","upper","startswith","endswith",
                 "join","isdigit","find","count","replace"),
           dict:("get","keys","items","values"), list:("append","count","index","sort","reverse")}
class StopLoop(Exception): pass
class Skip(Exception): pass
class Returned(Exception): pass


def size(x, depth=0):
    if depth>8:
        raise ValueError("Cấu trúc dữ liệu lồng quá sâu")
    if isinstance(x, int) and x.bit_length()>256:
        raise ValueError("Số nguyên quá lớn")
    if isinstance(x,float) and not math.isfinite(x):
        raise ValueError("Số không hữu hạn")
    if isinstance(x,(str,range,list,tuple,dict,set)):
        if len(x)>2048:
            raise ValueError("Tối đa 2048 phần tử hoặc ký tự")
        if not isinstance(x,(str,range)):
            values = x.items() if isinstance(x,dict) else x
            n=1
            for item in values:
                n+=size(item,depth+1)
                if n>8192:
                    raise ValueError("Dữ liệu trung gian quá lớn")
            return n
        return len(x)+1
    if x is not None and not isinstance(x,(int,float,bool)):
        raise ValueError("Kiểu dữ liệu ngoài phạm vi lab")
    return 1


def compute(kind,a,b):
    if kind not in OPS:raise ValueError("Toán tử chưa hỗ trợ")
    if kind in (ast.Pow,ast.LShift,ast.RShift) and (not isinstance(b,int) or abs(b)>128):
        raise ValueError("Số mũ hoặc số bit quá lớn")
    if kind is ast.Mod and isinstance(a,str):
        raise ValueError("Không dùng định dạng chuỗi bằng %")
    if kind is ast.Mult:
        for x,n in ((a,b),(b,a)):
            if isinstance(x,(str,tuple,list)) and isinstance(n,int) and len(x)*n>2048:
                raise ValueError("Phép lặp quá dài")
    return OPS[kind](a,b)


class Machine:
    def __init__(self,fn,args):
        if len(args)!=len(fn.args.args) or fn.args.vararg or fn.args.kwarg or fn.args.kwonlyargs or fn.args.posonlyargs:
            raise ValueError("Giữ nguyên số tham số của hàm mẫu")
        self.scope=dict(zip([x.arg for x in fn.args.args],deepcopy(args)))
        self.left=18000
        self.line=1
        self.output=[]

    def tick(self,node):
        self.left-=1
        self.line=getattr(node,"lineno",self.line)
        if self.left<0:raise ValueError("Vượt giới hạn bước chạy. Kiểm tra điều kiện lặp.")

    def assign(self,target,value):
        size(value)
        if isinstance(target,ast.Name):self.scope[target.id]=value
        elif isinstance(target,ast.Subscript):
            obj=self.expr(target.value)
            obj[self.expr(target.slice)]=value
            size(obj)
        elif isinstance(target,(ast.Tuple,ast.List)):
            if len(value)!=len(target.elts):raise ValueError("Không khớp số phần tử khi tách")
            for t,x in zip(target.elts,value):self.assign(t,x)
        else:raise ValueError("Vế trái phép gán không được hỗ trợ")
        if sum(size(x) for x in self.scope.values())>25000:raise ValueError("Vượt giới hạn bộ nhớ bài tập")

    def call(self,e):
        if e.keywords:raise ValueError("Lab dùng đối số theo vị trí")
        args=[self.expr(x) for x in e.args]
        if isinstance(e.func,ast.Name):
            name=e.func.id
            if name=="print":
                if len(self.output)<10:self.output.append(' '.join(map(str,args))[:400])
                return None
            if name not in FUNCTIONS:raise ValueError("Hàm chưa hỗ trợ trong lab: "+name)
            val=FUNCTIONS[name](*args)
            if name in ('zip','enumerate','reversed'):val=list(val)
            return val
        if isinstance(e.func,ast.Attribute):
            obj=self.expr(e.func.value)
            name=e.func.attr
            if name in METHODS.get(type(obj),()):
                if name=="replace" and len(args)>=2 and len(args[1])*(len(obj)+1)>10000:
                    raise ValueError("Kết quả thay thế có thể quá lớn")
                val=METHOD_DISPATCH[type(obj),name](obj,*args)
                if name in ('items','keys','values'):val=list(val)
                size(obj)
                return val
        raise ValueError("Chỉ gọi các hàm và phương thức trong danh sách lab")

    def expr(self,e):
        if e is None:return None
        self.tick(e)
        v=self._value(e)
        size(v)
        return v

    def _value(self,e):
        ev=self.expr
        if isinstance(e,ast.Name):
            if e.id not in self.scope:raise ValueError("Chưa có biến "+e.id)
            return self.scope[e.id]
        if isinstance(e,ast.Constant):return e.value
        if isinstance(e,ast.List):return [ev(x) for x in e.elts]
        if isinstance(e,ast.Tuple):return tuple(ev(x) for x in e.elts)
        if isinstance(e,ast.Set):return {ev(x) for x in e.elts}
        if isinstance(e,ast.Dict):return {ev(k):ev(v) for k,v in zip(e.keys,e.values)}
        if isinstance(e,ast.Subscript):
            a=ev(e.value)
            key=e.slice
            if isinstance(key,ast.Slice):return a[ev(key.lower):ev(key.upper):ev(key.step)]
            return a[ev(key)]
        if isinstance(e,ast.Compare):
            a=ev(e.left)
            for kind,right in zip(e.ops,e.comparators):
                b=ev(right)
                if not compute(type(kind),a,b):return False
                a=b
            return True
        if isinstance(e,ast.BinOp):return compute(type(e.op),ev(e.left),ev(e.right))
        if isinstance(e,ast.UnaryOp):return OPS[type(e.op)](ev(e.operand))
        if isinstance(e,ast.BoolOp):
            for x in e.values:
                value=ev(x)
                if bool(value)==isinstance(e.op,ast.Or):break
            return value
        if isinstance(e,ast.IfExp):return ev(e.body) if ev(e.test) else ev(e.orelse)
        if isinstance(e,ast.Call):return self.call(e)
        if isinstance(e,(ast.ListComp,ast.DictComp,ast.SetComp,ast.GeneratorExp)):
            if len(e.generators)!=1 or e.generators[0].is_async:raise ValueError("Dùng một vòng for cho mỗi comprehension")
            gen=e.generators[0]
            old=self.scope
            self.scope=old.copy()
            results={} if isinstance(e,ast.DictComp) else []
            for x in ev(gen.iter):
                self.tick(e)
                self.assign(gen.target,x)
                if all(ev(cond) for cond in gen.ifs):
                    if isinstance(results,dict):results[ev(e.key)]=ev(e.value)
                    else:results.append(ev(e.elt))
                    size(results)
            self.scope=old
            return set(results) if isinstance(e,ast.SetComp) else results
        raise ValueError("Biểu thức ngoài phạm vi lab: "+type(e).__name__)

    def block(self,stmts):
        for s in stmts:
            self.tick(s)
            if isinstance(s,ast.Return):raise Returned(self.expr(s.value))
            elif isinstance(s,ast.Pass):continue
            elif isinstance(s,ast.Expr):self.expr(s.value)
            elif isinstance(s,ast.If):self.block(s.body if self.expr(s.test) else s.orelse)
            elif isinstance(s,ast.Assign):
                v=self.expr(s.value)
                for t in s.targets:self.assign(t,v)
            elif isinstance(s,ast.AugAssign):
                self.assign(s.target,compute(type(s.op),self.expr(s.target),self.expr(s.value)))
            elif isinstance(s,ast.Break):raise StopLoop
            elif isinstance(s,ast.Continue):raise Skip
            elif isinstance(s,(ast.For,ast.While)):
                isfor=isinstance(s,ast.For)
                seq=iter(self.expr(s.iter)) if isfor else None
                while True:
                    self.tick(s)
                    if isfor:
                        try:x=next(seq)
                        except StopIteration:
                            self.block(s.orelse)
                            break
                        self.assign(s.target,x)
                    elif not self.expr(s.test):
                        self.block(s.orelse)
                        break
                    try:self.block(s.body)
                    except StopLoop:break
                    except Skip:continue
            else:raise ValueError("Lệnh ngoài phạm vi lab: "+type(s).__name__)


METHOD_DISPATCH={(t,name):getattr(t,name) for t,names in METHODS.items() for name in names}

def grade(name,code,full=True):
    if name not in EXERCISES or not isinstance(code,str) or len(code)>4000:
        raise ValueError("Bài không hợp lệ hoặc mã quá 4000 ký tự")
    tree=ast.parse(code)
    if len(tree.body)!=1 or not isinstance(tree.body[0],ast.FunctionDef) or tree.body[0].name!=name:
        raise ValueError("Chỉ định nghĩa một hàm tên "+name+" như đề bài")
    fn=tree.body[0]
    if fn.decorator_list or fn.args.defaults or fn.args.kw_defaults or getattr(fn,'type_params',[]):
        raise ValueError("Giữ khai báo hàm như mẫu")
    if any(isinstance(n,(ast.Import,ast.ImportFrom,ast.Global,ast.Nonlocal)) for n in ast.walk(fn)):
        raise ValueError("Không dùng import hoặc biến ngoài hàm trong bài này")
    rows=[]
    for args,want in EXERCISES[name]['cases'][:None if full else 1]:
        m=Machine(fn,args)
        result=None
        try:m.block(fn.body)
        except Returned as exc:result=exc.args[0]
        except Exception as exc:
            raise ValueError(f"Dòng {m.line} · {str(exc)[:180] or 'Kiểm tra cấu trúc vòng lặp'}") from None
        match=(result==want and isinstance(result,bool)==isinstance(want,bool))
        rows.append(dict(ok=match,got=repr(result)[:300],want=repr(want),inputs=repr(args)[1:-1],output=m.output))
    return dict(results=rows,passed=bool(full and all(row['ok'] for row in rows)))
