from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 1200, 630
BACKGROUND = '#0A0D10'
INK = '#EAF0F4'
MUTED = '#A7B2BB'

base = Image.open(ROOT / 'assets/a1-hero-metal-macro.jpg').convert('RGB')
scale = max(WIDTH / base.width, HEIGHT / base.height)
base = base.resize((round(base.width * scale), round(base.height * scale)), Image.Resampling.LANCZOS)
left = (base.width - WIDTH) // 2
top = (base.height - HEIGHT) // 2
base = base.crop((left, top, left + WIDTH, top + HEIGHT))
base = ImageEnhance.Brightness(base).enhance(0.28)
canvas = base.convert('RGBA')
overlay = Image.new('RGBA', canvas.size, (10, 13, 16, 150))
canvas = Image.alpha_composite(canvas, overlay)
logo = Image.open(ROOT / 'assets/parry-logo.png').convert('RGBA')
logo.thumbnail((94, 94), Image.Resampling.LANCZOS)
canvas.alpha_composite(logo, (72, 64))
draw = ImageDraw.Draw(canvas)
mono = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 88)
sans = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 34)
small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 20)
draw.text((72, 230), 'PARRY', font=mono, fill=INK)
draw.text((76, 370), 'Every command gets one last look.', font=sans, fill=INK)
draw.text((76, 520), 'QNX 8.0  /  MOTION-SAFETY GUARD', font=small, fill=MUTED)
output = canvas.convert('RGB')
output.save(ROOT / 'assets/a7-social-card-1200x630.jpg', quality=92)
(ROOT / 'public').mkdir(exist_ok=True)
output.save(ROOT / 'public/a7-social-card-1200x630.jpg', quality=92)
print('Wrote A7 social card at 1200x630')
