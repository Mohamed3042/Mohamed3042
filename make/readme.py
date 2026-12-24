"""Writes README.md: one black slab of pictures without a gap. Two halves share a line, so nothing may stand between them."""
import os

HOME = "https://mohamed3042.github.io/"
REPOS = "https://github.com/Mohamed3042?tab=repositories"
PHONE, CALM = "(max-width: 1011px)", "(prefers-reduced-motion: reduce)"


def panel(link, name, alt, moves=True, folder="pictures/", width="100%"):
    s = []
    if moves:
        s += [(f"{CALM} and {PHONE}", f"{name}-phone-still"), (CALM, f"{name}-still")]
    s += [(PHONE, f"{name}-phone")]
    out = [f'<a href="{link}"><picture>']
    out += [f'<source media="{m}" srcset="{folder}{f}.webp">' for m, f in s]
    out += [f'<img src="{folder}{name}.webp" width="{width}" align="top" alt="{alt}">', "</picture></a>"]
    return ("" if width != "100%" else "\n").join(out)


days = "../../raw/days/"   # this branch is drawn again every night
parts = [
    panel(HOME + "flagship-portfolio/", "name", "Black liquid rises, forms the name Mohamed Mahmoud, swallows it and leaves محمد محمود"),
    panel(REPOS, "days", "My year on GitHub: every drop is one day, and something swims underneath", folder=days),
    panel(REPOS, "tools", "Python, TypeScript, C#, React, Electron, Three.js, FastAPI, Playwright, Remotion", moves=False),
    panel(HOME + "flagship-portfolio/", "press", "Don’t read about my work. Press it. لا تقرأ عن عملي. جرّبه.", moves=False),
    panel(HOME + "flagship-portfolio/", "portfolio", "The portfolio. Hold still, and the watch runs."),
    panel(HOME + "mk-cinema/?demo", "cinema", "A dark cinema. The only light in it is the film.", width="50%")
    + panel(HOME + "mk-farm-prototype/", "farm", "A farm in Arabic. Run it. The sheep are invented.", width="50%"),
    panel(REPOS, "end", "The liquid runs out", moves=False),
]
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "README.md")
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write('<p align="center">\n' + "".join(parts) + "\n</p>\n")
