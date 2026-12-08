from pathlib import Path
import sys
sys.path.insert(0,str(Path('.local/python').resolve()))
import zxingcpp
from PIL import Image
qr=zxingcpp.read_barcode(Image.open('.local/test-results/qr.gif'))
assert qr is not None, 'The QR image must decode.'
assert qr.text=='https://all-that-weve-become.unhurriedmesa16.chatgpt.site',qr.text
print('Independent QR decoder confirms the exact deployed origin. Owner platform access is still required.')
