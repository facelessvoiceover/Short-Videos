"""Stand aus dem Repo auf einen Blick, nur lesen, 0 Credits: letzte und nächste Folgen, geplante Credits. Aufruf: python3 northloom/stand.py [Credits übrig] [Erneuerung JJJJ-MM-TT]"""
import sys
import nl


def bericht(plan, heute, rest=None, bis=None):
    fertig = [z for z in plan if nl.url(z)]
    offen = sorted((z for z in plan if z[nl.STATUS] == "geplant"), key=lambda z: z[nl.DATUM])
    l = [f"Heute: {heute}", f"Folgen mit Video: {len(fertig)}, geplant: {len(offen)}"]
    l += [f"  zuletzt  {nl.kennung(z)}  {z[nl.DATUM]}  {nl.titel(z)}  {nl.url(z)}" for z in fertig[-2:]]
    l += [f"  {'FÄLLIG ' if z[nl.DATUM] <= heute else 'geplant'}  {nl.kennung(z)}  {z[nl.DATUM]}  {nl.titel(z)}  {z[nl.CREDITS]} Credits" for z in offen[:6]]
    if rest is not None and bis:
        summe = sum(int(z[nl.CREDITS]) for z in offen if z[nl.DATUM] < bis)
        l.append(f"Credits: {rest} übrig, bis {bis} geplant {summe}, danach {rest - summe}")
    return "\n".join(l)


if __name__ == "__main__":
    a = sys.argv[1:]
    print(bericht(nl.plan(), nl.jetzt().date().isoformat(), int(a[0]) if a else None, a[1] if len(a) > 1 else None))
