from PIL import Image
import os

raw_path = 'og-raw.png'
out_path = os.path.join('public', 'og-image.png')

image = Image.open(raw_path).convert('RGB')
image = image.resize((1200, 630), Image.LANCZOS)
os.makedirs(os.path.dirname(out_path), exist_ok=True)
image.save(out_path, format='PNG', optimize=True)
os.remove(raw_path)

print(f'Wrote {out_path} ({os.path.getsize(out_path) / 1024:.1f} KB, {image.size[0]}x{image.size[1]})')
