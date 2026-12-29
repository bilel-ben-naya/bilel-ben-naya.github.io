# le même réseau, en quatre morceaux : les convolutions passent par OpenVINO (AMX, bf16), le reste par onnxruntime
import numpy as np,openvino as ov,os
from lp import ses,SP
d='/dense_motion_network/'; s1,s3=ses('sp1.onnx'),ses('sp3.onnx'); c=ov.Core(); cfg={'INFERENCE_PRECISION_HINT':'bf16','PERFORMANCE_HINT':'LATENCY'}
def charge(f,formes=None):
    m=c.read_model(f)
    if formes: m.reshape(formes)
    return c.compile_model(m,'CPU',cfg)
q2=charge('sp2.onnx'); q4=charge('spade_b.onnx'); N1=[o.name for o in s1.get_outputs()]
def tete(f3,kd,ks):
    r=s1.run(None,{'feature_3d':f3,'kp_driving':kd,'kp_source':ks}); r=dict(zip(N1,r)); a=q2({i.get_any_name():r[i.get_any_name()] for i in q2.inputs}); a={o.get_any_name():v for o,v in a.items()}
    m=s3.run(None,{d+'Sigmoid_output_0':a[d+'Sigmoid_output_0'],d+'Transpose_1_output_0':a[d+'Transpose_1_output_0'],'feature_3d':f3})[0]; return q4([m])[0]
