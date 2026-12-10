from math import atan2, cos, pi, sin
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

DESTINATION = Path(__file__).resolve().with_name("MoneyControl-UML.pdf")
FONTS = Path(r"C:\Windows\Fonts")
pdfmetrics.registerFont(TTFont("UI", str(FONTS / "segoeui.ttf")))
pdfmetrics.registerFont(TTFont("UI Bold", str(FONTS / "segoeuib.ttf")))
W, H = A4
INK = "#15273B"
SUB = "#405565"
LINE = "#607888"
BORDER = "#BCCDD3"
TEAL = "#006251"
GREEN = "#EAF7F2"
BLUE = "#EEF4FD"
SKY = "#345C8B"
PALE = "#F5F9F9"
WHITE = "#FFFFFF"
BRANCH = "#89513A"
PEACH = "#FFF4EC"

c = Canvas(str(DESTINATION), pagesize=A4, pageCompression=1)
c.setTitle("UML-диаграммы MoneyControl")
c.setAuthor("MoneyControl")
c.setSubject("Диаграмма вариантов использования и диаграмма деятельности")


def color(value):
    return HexColor(value)


def text(x, y, value, size=11, shade=INK, bold=False, center=False):
    c.setFillColor(color(shade))
    c.setFont("UI Bold" if bold else "UI", size)
    if center:
        c.drawCentredString(x, H - y, value)
    else:
        c.drawString(x, H - y, value)


def label(x, y, lines, size=10.8, shade=INK, bold=False, leading=13):
    if isinstance(lines, str):
        lines = [lines]
    base = y + size * 0.32 - (len(lines) - 1) * leading / 2
    for index, line in enumerate(lines):
        text(x, base + index * leading, line, size, shade, bold, center=True)


def rect(x, y, w, h, fill, stroke=None, radius=0, width=1):
    c.setFillColor(color(fill))
    c.setStrokeColor(color(stroke or fill))
    c.setLineWidth(width)
    if radius:
        c.roundRect(x, H - y - h, w, h, radius, stroke=bool(stroke), fill=1)
    else:
        c.rect(x, H - y - h, w, h, stroke=bool(stroke), fill=1)


def circle(x, y, radius, fill, stroke=None, width=1):
    c.setFillColor(color(fill))
    c.setStrokeColor(color(stroke or fill))
    c.setLineWidth(width)
    c.circle(x, H - y, radius, stroke=bool(stroke), fill=1)


def polygon(points, fill, stroke=None, width=1):
    c.setFillColor(color(fill))
    c.setStrokeColor(color(stroke or fill))
    c.setLineWidth(width)
    p = c.beginPath()
    p.moveTo(points[0][0], H - points[0][1])
    for x, y in points[1:]:
        p.lineTo(x, H - y)
    p.close()
    c.drawPath(p, fill=1, stroke=bool(stroke))


def line(points, shade=LINE, width=1.2, arrow=False):
    c.setStrokeColor(color(shade))
    c.setLineWidth(width)
    c.setLineJoin(1)
    c.setLineCap(1)
    p = c.beginPath()
    p.moveTo(points[0][0], H - points[0][1])
    for x, y in points[1:]:
        p.lineTo(x, H - y)
    c.drawPath(p, fill=0, stroke=1)
    if arrow:
        x, y = points[-1]
        px, py = points[-2]
        angle = atan2(y - py, x - px)
        # Open arrowhead for a UML control flow.
        arms = [(x - 6.5 * cos(angle + t), y - 6.5 * sin(angle + t))
                for t in (-pi / 6, pi / 6)]
        line([arms[0], (x, y), arms[1]], shade, width)


def flow(*points, shade=LINE):
    line(points, shade, arrow=True)


def header(kicker, title, description):
    rect(36, 34, 19, 3, TEAL, radius=1.5)
    text(65, 39, kicker, 10, TEAL, bold=True)
    text(36, 73, title, 27, INK, bold=True)
    text(36, 95, description, 11, SUB)


def footer(page, caption):
    line([(36, 803), (W - 36, 803)], BORDER, .75)
    text(36, 821, caption, 9, SUB)
    text(W - 62, 821, f"{page} / 2", 9, SUB)


def actor(x, y, lines, shade=INK):
    circle(x, y - 25, 8, WHITE, shade, 1.55)
    line([(x, y - 16), (x, y + 10)], shade, 1.55)
    line([(x - 17, y - 5), (x + 17, y - 5)], shade, 1.55)
    line([(x - 14, y + 26), (x, y + 10), (x + 14, y + 26)], shade, 1.55)
    label(x, y + 43, lines, 9.4, shade, bold=True, leading=12)


def use_case(x, y, title, external=False):
    c.setFillColor(color(GREEN if external else WHITE))
    c.setStrokeColor(color(TEAL if external else LINE))
    c.setLineWidth(1)
    c.ellipse(x - 145, H - y - 17.5, x + 145, H - y + 17.5, stroke=1, fill=1)
    label(x, y, title, 10.4, TEAL if external else INK, bold=external)


def action(x, y, title, w=202, h=34, role="system"):
    fill, outline = {"user": (BLUE, SKY), "system": (GREEN, TEAL),
                     "exception": (PEACH, BRANCH)}[role]
    rect(x - w / 2, y - h / 2, w, h, fill, outline, 8, .9)
    label(x, y, title, 10.5, leading=12.8)


def diamond(x, y, a, b, title=None):
    polygon([(x - a, y), (x, y - b), (x + a, y), (x, y + b)],
            WHITE, LINE, 1.05)
    if title:
        label(x, y, title, 9.9, bold=True, leading=11.4)


def legend_item(x, y, role, name):
    fill, edge = {"user": (BLUE, SKY), "system": (GREEN, TEAL),
                  "exception": (PEACH, BRANCH)}[role]
    rect(x, y - 8.5, 11, 9, fill, edge, 2, .8)
    text(x + 17, y, name, 9.2, SUB)


def use_case_page():
    header("MONEYCONTROL  /  USE CASE", "Диаграмма вариантов использования",
           "Основные действия пользователя в веб-приложении")
    rect(123, 129, 349, 620, PALE, BORDER, 0, 1.15)
    text(141, 154, "MoneyControl", 13, TEAL, bold=True)

    cases = [
        "Добавить доход или расход",
        "Просматривать и фильтровать историю",
        "Редактировать и повторять операции",
        "Перемещать операции в корзину",
        "Восстанавливать операции из корзины",
        "Смотреть аналитику и советы",
        "Установить месячный лимит",
        "Управлять целями накоплений",
        "Импортировать или экспортировать данные",
        "Настраивать локальный профиль",
        "Обновить курсы валют",
    ]
    rows = [184 + 53.7 * index for index in range(len(cases))]
    line([(76, 433), (93, 433)], LINE, .9)
    for y in rows:
        line([(93, 433), (152.5, y)], LINE, .9)
    line([(442.5, rows[-1]), (514, rows[-1])], TEAL, 1.05)

    for index, (y, title) in enumerate(zip(rows, cases)):
        use_case(297.5, y, title, external=index == len(cases) - 1)
    actor(59, 438, "Пользователь")
    actor(531, rows[-1] + 5, ["Сервис курсов", "ExchangeRate-API"], TEAL)

    footer(1, "Овал обозначает вариант использования, прямоугольник задаёт границу системы.")
    c.showPage()


def activity_page():
    header("MONEYCONTROL  /  ACTIVITY", "Добавление дохода или расхода",
           "Диаграмма деятельности для сценария «Добавить доход или расход»")
    legend_item(36, 115, "user", "Действие пользователя")
    legend_item(179, 115, "system", "Действие MoneyControl")
    legend_item(321, 115, "exception", "Действие при ошибке")

    x = 281
    left = 107
    right = 476

    flow((x, 143), (x, 151))
    flow((x, 179), (x, 187))
    flow((x, 203), (x, 207))
    flow((x, 249), (x, 260))
    flow((192, 286), (left, 286), (left, 315))
    flow((left, 357), (left, 369))
    flow((left, 405), (left, 422), (x - 8, 422))
    flow((x, 312), (x, 414))
    flow((x, 430), (x, 439))
    flow((x, 469), (x, 479))
    flow((x + 91, 505), (right - 76, 505), shade=BRANCH)
    flow((right, 485), (right, 195), (x + 8, 195), shade=BRANCH)
    flow((x, 531), (x, 543))
    flow((x, 583), (x, 593))
    flow((x, 627), (x, 634))
    flow((x, 686), (x, 701))
    flow((x + 91, 660), (right, 660), (right, 701), shade=BRANCH)
    flow((x, 739), (x, 751))
    flow((right, 739), (right, 759), (x + 8, 759), shade=BRANCH)
    flow((x, 767), (x, 775))

    circle(x, 137, 6, INK)
    action(x, 165, "Открыть форму новой операции", w=223, h=28, role="user")
    diamond(x, 195, 8, 8)
    action(x, 228, ["Указать тип, валюту, сумму, дату,", "категорию и описание"],
           w=235, h=42, role="user")
    diamond(x, 286, 89, 26, "Валюта KZT?")
    text(126, 278, "[нет]", 9.3, SUB)
    text(291, 341, "[да]", 9.3, SUB)
    action(left, 336, ["Подставить доступный курс", "и показать сумму в ₸"],
           w=158, h=42)
    action(left, 387, ["При необходимости", "указать курс вручную"],
           w=158, h=36, role="user")
    diamond(x, 422, 8, 8)
    action(x, 454, "Нажать «Сохранить операцию»", w=223, h=30, role="user")
    diamond(x, 505, 91, 26, "Данные корректны?")
    text(373, 497, "[нет]", 9.2, BRANCH)
    text(291, 540, "[да]", 9.2, SUB)
    action(right, 505, ["Показать ошибку", "ввода"], w=152, h=40, role="exception")
    text(487, 397, "Исправить", 9.2, BRANCH)
    text(487, 409, "данные", 9.2, BRANCH)
    action(x, 563, ["Добавить операцию и попытаться", "сохранить её в LocalStorage"], w=227, h=40)
    action(x, 610, ["Обновить историю и аналитику,", "закрыть форму"], w=227, h=34)
    diamond(x, 660, 91, 26, ["Запись сохранена", "в браузере?"])
    text(291, 696, "[да]", 9.2, SUB)
    text(410, 652, "[нет]", 9.2, BRANCH)
    action(x, 720, ["Показать сообщение", "«Операция сохранена»"], w=204, h=38)
    action(right, 720, ["Предупредить, что запись", "осталась в памяти"], w=161, h=38,
           role="exception")
    diamond(x, 759, 8, 8)
    circle(x, 783, 8, WHITE, INK, 1.2)
    circle(x, 783, 4.8, INK)

    footer(2, "Условия перехода указаны в квадратных скобках.")
    c.showPage()


use_case_page()
activity_page()
c.save()

