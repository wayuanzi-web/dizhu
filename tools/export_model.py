#!/usr/bin/env python3
"""DouZero-WP 官方權重（Apache-2.0）→ model/*.bin。12 位元整數（兩個值放 3 個位元組）、每列各自縮放；偏差值與縮放用 float32。
用法：export_model.py <放 {landlord,landlord_down,landlord_up}_fast.onnx 的資料夾> [f32]"""
import sys, os, numpy as np, onnx
from onnx import numpy_helper as nh
src=sys.argv[1]; f32=len(sys.argv)>2; out=os.path.join(os.path.dirname(__file__),'..','model')
for n in ('landlord','landlord_down','landlord_up'):
    t={x.name:nh.to_array(x) for x in onnx.load(f'{src}/{n}_fast.onnx').graph.initializer}
    W=[v for k,v in t.items() if v.shape==(1,512,162)][0][0]; R=[v for k,v in t.items() if v.shape==(1,512,128)][0][0]; B=[v for k,v in t.items() if v.shape==(1,1024)][0][0]
    mats=[W,R]+[t[f'm.dense{i}.weight'] for i in range(1,7)]; vec=[B[:512]+B[512:]]+[t[f'm.dense{i}.bias'] for i in range(1,7)]
    if f32: open(f'/home/claude/dz/{n}.f32','wb').write(b''.join(a.astype('<f4').tobytes() for a in vec+mats)); continue
    fl=[a.astype('<f4').tobytes() for a in vec]; q=[]
    for m in mats:
        s=np.abs(m).max(1)/2047; s[s==0]=1; fl.append(s.astype('<f4').tobytes()); v=(np.round(m/s[:,None]).astype(np.int32).ravel()+2048).reshape(-1,2); q.append(np.stack([v[:,0]&255,(v[:,0]>>8)|((v[:,1]&15)<<4),v[:,1]>>4],1).astype(np.uint8).tobytes())
    d=b''.join(fl)+b''.join(q); open(f'{out}/{n}.bin','wb').write(d); print(n,len(d))
