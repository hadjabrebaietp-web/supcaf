#!/usr/bin/env python3
"""Génère les icônes icon-192.png et icon-512.png pour SupCaf"""
from PIL import Image, ImageDraw, ImageFont
import os

def make_icon(size, filename):
    img = Image.new('RGB', (size, size), '#1a1a2e')
    draw = ImageDraw.Draw(img)
    
    # Cercle accent
    margin = size // 8
    draw.ellipse([margin, margin, size-margin, size-margin], fill='#7c4dff')
    
    # Texte "SC"
    font_size = size // 3
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', font_size)
    except:
        font = ImageFont.load_default()
    
    text = 'SC'
    bbox = draw.textbbox((0,0), text, font=font)
    tw = bbox[2]-bbox[0]
    th = bbox[3]-bbox[1]
    x = (size - tw) // 2 - bbox[0]
    y = (size - th) // 2 - bbox[1]
    draw.text((x, y), text, fill='white', font=font)
    
    img.save(filename)
    print(f'✓ {filename} ({size}x{size})')

make_icon(192, '/home/claude/supcaf/icon-192.png')
make_icon(512, '/home/claude/supcaf/icon-512.png')
print('Icônes générées !')
