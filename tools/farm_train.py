"""訓練小農民腦。用法：python3 tools/farm_train.py 輸出.npz 隱藏層 輪數 資料.bin..."""
import sys, time, numpy as np, torch
torch.manual_seed(1); np.random.seed(1); torch.set_num_threads(2)
SL = 82
def load(fs):
    St, N, Rows, Q = [], [], [], []
    for f in fs:
        b = open(f, 'rb').read(); p = 0
        while p + SL < len(b):
            n = b[p + SL]; e = p + SL + 1 + n * 21
            if e > len(b): break
            St.append(np.frombuffer(b, np.uint8, SL, p)); r = np.frombuffer(b, np.uint8, n * 21, p + SL + 1).reshape(n, 21)
            Rows.append(r[:, :17]); Q.append(r[:, 17:].copy().view('<f4')[:, 0]); N.append(n); p = e
    return np.stack(St), np.array(N), np.concatenate(Rows), np.concatenate(Q)
def therm(x):                                   # (…,15) 張數 → (…,54)
    a = x[..., :13, None]; k = torch.arange(1, 5)
    return torch.cat([(a >= k).flatten(-2), x[..., 13:15] > 0], -1)
def onehot(x, n): return torch.nn.functional.one_hot(x.long().clamp(0, n - 1), n).bool()
def sfeat(s):                                   # 狀態 335 格
    return torch.cat([therm(s[:, i:i + 15]) for i in (0, 15, 30, 45, 60)] + [onehot(s[:, 75], 3), onehot(s[:, 76], 21), onehot(s[:, 77], 18), onehot(s[:, 78], 6), onehot(s[:, 79], 2), onehot(s[:, 80], 15)], 1).float()
def afeat(a, hand):                             # 出法 125 格
    mv = a[:, :15]; return torch.cat([therm(mv).float(), therm(hand - mv).float(), onehot(a[:, 15], 15).float(), (a[:, 16:17].float() / 8 - 6) / 8, (mv.sum(1, keepdim=True) == 0).float()], 1)
class Net(torch.nn.Module):
    def __init__(s, h):
        super().__init__(); s.a = torch.nn.Linear(335 , h); s.b = torch.nn.Linear(125, h, bias=False); s.c = torch.nn.Linear(h, 48); s.d = torch.nn.Linear(48, 1)
    def forward(s, sf, af, g): x = torch.relu(s.a(sf)[g] + s.b(af)); return s.d(torch.relu(s.c(x)))[:, 0]
if __name__ == '__main__':
    out, H, EP, fs = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4:]
    S, N, A, Q = load(fs); off = np.concatenate([[0], np.cumsum(N)]); D = len(N); V = min(8000, D // 10); print('決定', D, '出法', len(A), flush=True)
    S = torch.from_numpy(S.astype(np.int16)); A = torch.from_numpy(A.astype(np.int16)); Q = torch.from_numpy(Q)
    net = Net(H); BS = 512; tot = int(EP * (D - V) / BS); opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-4); sch = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, total_steps=tot + 1)
    def batch(ix):
        n = N[ix]; g = torch.from_numpy(np.repeat(np.arange(len(ix)), n)); r = torch.from_numpy(np.concatenate([np.arange(off[i], off[i + 1]) for i in ix])); s = S[torch.from_numpy(ix)]
        return sfeat(s), afeat(A[r], s[g][:, :15]), g, Q[r], len(ix)
    def lsm(x, g, m):
        mx = torch.full((m,), -1e9).scatter_reduce(0, g, x, 'amax'); return x - mx[g] - torch.log(torch.zeros(m).scatter_add(0, g, torch.exp(x - mx[g])))[g]
    def ev():
        t = 0; c = 0
        with torch.no_grad():
            for i in range(0, V, 1000):
                sf, af, g, q, m = batch(np.arange(D - V + i, min(D, D - V + i + 1000))); p = net(sf, af, g)
                bq = torch.full((m,), -9.).scatter_reduce(0, g, q, 'amax'); mp = torch.full((m,), -99.).scatter_reduce(0, g, p, 'amax'); pk = torch.full((m,), -9.).scatter_reduce(0, g, torch.where(p >= mp[g], q, torch.tensor(-9.)), 'amax'); t += (bq - pk).sum().item(); c += (bq - pk < 1e-6).sum().item()
        return t / V, c / V
    t0 = time.time(); al = 0; perm = np.random.permutation(D - V); pp = 0
    for k in range(tot):
        if pp + BS > len(perm): perm = np.random.permutation(D - V); pp = 0
        sf, af, g, q, m = batch(np.sort(perm[pp:pp + BS])); pp += BS; p = net(sf, af, g); T = .05
        lt = lsm(q / T, g, m); loss = (torch.exp(lt) * (lt - lsm(p / T, g, m))).sum() / m + 2 * ((p - q) ** 2).mean()
        opt.zero_grad(); loss.backward(); opt.step(); sch.step(); al += loss.item()
        if (k + 1) % max(1, tot // 8) == 0: print(k + 1, '/', tot, 'loss %.4f' % (al / max(1, tot // 8)), '每決定虧 %.4f 同大師 %.3f' % ev(), int(time.time() - t0), 's', flush=True); al = 0
    np.savez(out, **{k: v.detach().numpy() for k, v in net.state_dict().items()})
