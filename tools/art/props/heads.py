"""Puts the seven Rocketbox head textures and their hair cards in one 2048 x 1536 picture."""
import sys; sys.path.insert(0, '/home/user/pw/py')
from PIL import Image, ImageEnhance, ImageFilter
import numpy as np
RB = '/home/user/cc0/Microsoft-Rocketbox/Assets/Avatars/'
H = [('Adults/Male_Adult_03', 'm004', 0), ('Adults/Female_Adult_01', 'f001', 1), ('Professions/Business_Male_04', 'm015', 0), ('Adults/Female_Adult_07', 'f007', 1), ('Professions/Delivery_Male_01', 'm112', 0), ('Adults/Female_Adult_15', 'f018', 1), ('Adults/Male_Adult_05', 'm009', 1)]
A = Image.new('RGBA', (2048, 1536), (90, 70, 60, 255)); k = 0
for i, (d, c, op) in enumerate(H):
    h = Image.open(f'{RB}{d}/Textures/{c}_head_color.tga').convert('RGB').resize((512, 512), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 0)); A.paste(h, ((i % 4) * 512, i // 4 * 512))
    if op:
        o = Image.open(f'{RB}{d}/Textures/{c}_opacity_color.tga').convert('RGBA').resize((512, 512), Image.LANCZOS); a = np.asarray(o).astype(float); rgb, al = a[..., :3], a[..., 3:]
        b = rgb * (al > 60); w = (al > 60) * 1.; from scipy import ndimage as nd  # bleed colour outwards
        bl = nd.gaussian_filter(b, (6, 6, 0)) / np.maximum(nd.gaussian_filter(w, (6, 6, 0)), 1e-3); rgb = np.where(al > 60, rgb, bl); A.paste(Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(al * 1.5, 0, 255)]).astype(np.uint8)), (k * 512, 1024)); k += 1
A.save('/home/user/wt-props/assets/props/heads.webp', quality=84, method=6, alpha_quality=70); import os; print(os.path.getsize('/home/user/wt-props/assets/props/heads.webp'))
