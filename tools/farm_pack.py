"""把訓練結果打包成 src/57-farmw.js（每列 8 位元）。用法：python3 tools/farm_pack.py 權重.npz [輸出.js]"""
import sys, base64, json, numpy as np
z = np.load(sys.argv[1]); out = []
for k, w, b in (('a', z['a.weight'].T, z['a.bias']), ('b', z['b.weight'].T, None), ('c', z['c.weight'], z['c.bias']), ('d', z['d.weight'], z['d.bias'])):
    s = np.abs(w).max(1) / 127 + 1e-12; q = np.round(w / s[:, None]).astype(np.int8)
    o = dict(k=k, n=w.shape[0], m=w.shape[1], s=[float('%.5g' % v) for v in s], d=base64.b64encode(q.tobytes()).decode())
    if b is not None: o['b'] = [float('%.5g' % v) for v in b]
    out.append(o)
t = "'use strict';\n/* 小農民腦的權重（tools/farm_pack.py 產生，不要手改）。由 DouZero-WP 蒸餾而來，授權見 model/LICENSE-DouZero.txt */\nFARM_W=" + json.dumps(out, separators=(',', ':')) + ";\n"
open(sys.argv[2] if len(sys.argv) > 2 else 'src/57-farmw.js', 'w').write(t); print(len(t), 'bytes')
