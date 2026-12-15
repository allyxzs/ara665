#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (900x520) do ARA 665.

Cena: robô de brinquedo de lata atrás do balcão de madeira — antena,
olhos de lâmpada, boca de grade, medidor de confiança no peito,
sineta e balão de fala. No GIF, a conversa da demo avança: responde,
duvida (olhos âmbar), não entende e carimba PASSADO PARA HUMANO.
Só PIL + fontes DejaVu do sistema; determinístico.
"""
import math
import os
import textwrap

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ASSETS = os.path.join(RAIZ, "assets")
W, H = 900, 520

SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_R = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


def robo(d, cx, estado, confianca):
    cor_olho = {"ok": (242, 201, 76), "duvida": (232, 163, 61),
                "escalado": (217, 95, 95)}[estado]
    # antena
    d.line([cx, 108, cx, 72], fill=(138, 143, 148), width=5)
    d.ellipse([cx - 11, 48, cx + 11, 70], fill=(176, 58, 58),
              outline=(110, 34, 34), width=3)
    # cabeça de lata
    d.rounded_rectangle([cx - 95, 108, cx + 95, 238], radius=18,
                        fill=(195, 204, 210), outline=(92, 96, 102), width=4)
    d.rounded_rectangle([cx - 85, 118, cx + 85, 228], radius=14,
                        outline=(255, 255, 255), width=2)
    for x, y in [(cx - 78, 124), (cx + 78, 124), (cx - 78, 222), (cx + 78, 222)]:
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(124, 131, 138),
                  outline=(92, 96, 102))
    # orelhas
    for x in (cx - 112, cx + 94):
        d.rounded_rectangle([x, 150, x + 18, 198], radius=4,
                            fill=(174, 184, 191), outline=(92, 96, 102), width=3)
    # olhos de lâmpada
    for x in (cx - 42, cx + 42):
        d.ellipse([x - 24, 138, x + 24, 186], fill=cor_olho,
                  outline=(92, 96, 102), width=4)
        d.ellipse([x - 12, 146, x + 2, 160], fill=(255, 248, 220))
    # boca de grade
    d.rounded_rectangle([cx - 52, 198, cx + 52, 228], radius=7,
                        fill=(60, 64, 70), outline=(92, 96, 102), width=3)
    for i in range(-3, 4):
        d.line([cx + i * 13, 200, cx + i * 13, 226], fill=(140, 146, 152), width=4)
    # pescoço sanfonado
    for i in range(3):
        y = 240 + i * 7
        d.rectangle([cx - 28, y, cx + 28, y + 5], fill=(138, 143, 148),
                    outline=(92, 96, 102))
    # tronco vermelho com braços
    for lado in (-1, 1):
        x0 = cx + lado * 108
        d.rounded_rectangle([min(x0, x0 + lado * 26), 268,
                             max(x0, x0 + lado * 26), 372], radius=13,
                            fill=(174, 184, 191), outline=(92, 96, 102), width=3)
        for i in range(4):
            y = 288 + i * 22
            d.line([min(x0, x0 + lado * 26) + 3, y,
                    max(x0, x0 + lado * 26) - 3, y], fill=(140, 146, 152), width=3)
    d.rounded_rectangle([cx - 110, 262, cx + 110, 386], radius=14,
                        fill=(168, 60, 38), outline=(94, 32, 19), width=4)
    # medidor de confiança
    d.pieslice([cx - 62, 282, cx + 62, 382], start=180, end=360,
               fill=(246, 236, 212), outline=(94, 32, 19), width=3)
    d.rectangle([cx - 62, 330, cx + 62, 336], fill=(246, 236, 212))
    for ini, fim, cor in [(180, 252, (181, 83, 60)), (252, 297, (201, 147, 43)),
                          (297, 360, (46, 125, 107))]:
        d.arc([cx - 54, 290, cx + 54, 374], start=ini, end=fim, fill=cor, width=9)
    ang = math.radians(180 + confianca * 180)
    d.line([cx, 332, cx + 46 * math.cos(ang), 332 + 46 * math.sin(ang)],
           fill=(51, 38, 26), width=5)
    d.ellipse([cx - 6, 326, cx + 6, 338], fill=(51, 38, 26))
    d.text((cx, 348), "CONFIANÇA", font=fonte(MONO_B, 11),
           fill=(246, 236, 212), anchor="mm")
    for i, cor in enumerate([(46, 125, 107), (242, 201, 76), (58, 110, 165)]):
        x = cx - 36 + i * 36
        d.ellipse([x - 10, 362, x + 10, 382], fill=cor, outline=(60, 30, 20), width=2)


def cena(cliente, fala, meta, estado, confianca, carimbo=False):
    img = Image.new("RGB", (W, H), (74, 56, 38))
    d = ImageDraw.Draw(img)
    for y in range(0, H, 46):
        d.line([0, y, W, y], fill=(66, 50, 34), width=2)
    d.text((W // 2, 30), "ARA 665 · Chatbot de Atendimento",
           font=fonte(SERIF, 26), fill=(240, 226, 196), anchor="mm")
    robo(d, 300, estado, confianca)
    # balcão de madeira
    d.rounded_rectangle([90, 380, 810, 492], radius=8, fill=(111, 69, 37),
                        outline=(74, 45, 21), width=4)
    d.rectangle([90, 380, 810, 404], fill=(138, 90, 51))
    d.line([90, 404, 810, 404], fill=(60, 38, 18), width=3)
    for x in range(150, 810, 110):
        d.line([x, 410, x, 486], fill=(92, 57, 30), width=3)
    # sineta
    d.pieslice([724, 348, 780, 396], start=180, end=360, fill=(201, 147, 43),
               outline=(138, 109, 44), width=3)
    d.ellipse([746, 340, 758, 352], fill=(138, 109, 44))
    d.rectangle([716, 372, 788, 380], fill=(106, 90, 68))
    # balão de fala
    d.rounded_rectangle([470, 96, 852, 300], radius=16, fill=(251, 244, 226),
                        outline=(138, 109, 44), width=3)
    d.polygon([(486, 150), (446, 178), (488, 196)], fill=(251, 244, 226),
              outline=(138, 109, 44))
    d.text((492, 116), "CLIENTE", font=fonte(MONO_B, 12), fill=(138, 122, 90))
    y = 138
    for linha in textwrap.wrap(cliente, 38):
        d.text((492, y), linha, font=fonte(SERIF_R, 17), fill=(51, 38, 26))
        y += 22
    y += 8
    d.text((492, y), "ROBÔ DE LATA", font=fonte(MONO_B, 12), fill=(138, 122, 90))
    y += 22
    for linha in textwrap.wrap(fala, 38)[:4]:
        d.text((492, y), linha, font=fonte(SERIF_R, 17), fill=(90, 74, 51))
        y += 22
    d.text((492, 278), meta, font=fonte(MONO, 12), fill=(138, 122, 90))
    if carimbo:
        selo = Image.new("RGBA", (330, 52), (0, 0, 0, 0))
        sd = ImageDraw.Draw(selo)
        sd.rounded_rectangle([2, 2, 328, 50], radius=6, outline=(163, 22, 33, 255), width=4)
        sd.rounded_rectangle([9, 9, 321, 43], radius=4, outline=(163, 22, 33, 255), width=2)
        sd.text((165, 26), "PASSADO PARA HUMANO", font=fonte(MONO_B, 19),
                fill=(163, 22, 33, 255), anchor="mm")
        img.paste(selo.rotate(4, expand=True), (486, 316),
                  selo.rotate(4, expand=True))
    d.text((W // 2, 508), "127.0.0.1:6650 · motor de regras local · sem IA · nada sai desta máquina",
           font=fonte(SERIF_R, 13), fill=(201, 177, 138), anchor="mm")
    return img


QUADROS = [
    ("Olá, bom dia!", "Olá, Marina! Sou o robozinho de lata do balcão.",
     "responder · saudacao · confiança 0.83", "ok", 0.83, False),
    ("Qual o horário de funcionamento?", "Segunda a sábado, das 8h às 18h.",
     "responder · horario · confiança 0.86", "ok", 0.86, False),
    ("E o preço da entrega?", "Você quer saber de entrega ou de preços?",
     "esclarecer · confiança 0.43", "duvida", 0.43, False),
    ("blorp zzz quixote", "Hmm, essa eu não entendi. Pode reformular?",
     "fallback · confiança 0.00", "duvida", 0.05, False),
    ("asdf qwer zxcv", "Duas vezes sem entender: chamando um humano com o resumo.",
     "escalar · confiança 0.00", "escalado", 0.05, True),
    ("alguém aí?", "Sua conversa já está com uma pessoa da equipe.",
     "escalar · humano assumiu", "escalado", 1.0, True),
]


def main():
    os.makedirs(ASSETS, exist_ok=True)
    cena(*QUADROS[1]).save(os.path.join(ASSETS, "print.png"))
    quadros = [cena(*q) for q in QUADROS]
    quadros[0].save(os.path.join(ASSETS, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=1400, loop=0)
    print("assets/print.png e assets/demo.gif gerados")


if __name__ == "__main__":
    main()
