"""Counts of the words each page's question turns on, per case, pair and run.

Usage: python3 -I counts.py records.jsonl > counts.txt
One line per case and pair: one cell per run (repeat 0, 1, 2), each cell
the counts named in the section's header, read from the window the
question is about. VoiceOver's "<window>: item text" is not counted.
Counting is plain substring counting, case kept, on the window's phrases
joined by a space.
"""
import json, sys

recs = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8')]
PAIRS = [('nvda', 'chromium', 'N-chr'), ('nvda', 'firefox', 'N-ff'),
         ('voiceover', 'chromium', 'VO chr'), ('voiceover', 'webkit', 'VO wk')]


def runs(check, case):
    for reader, browser, short in PAIRS:
        rs = sorted((r for r in recs if r['check'] == check and r['page'] + r['mode'] == case
                     and r['reader'] == reader and r['browser'] == browser),
                    key=lambda r: r['repeat'])
        yield short, rs


def text(r, w):
    return ' '.join(r['windows'].get(w, []))


def table(title, check, cases, cell):
    print(f'\n## {title}')
    for case in cases:
        for short, rs in runs(check, case):
            print(f'{case:42} {short:7} ' + '  '.join(cell(r) for r in rs))


# Row 5
table('pagination: the focus window says "Previous page" whole (W), "Previouspage" (P), "Previous, page" (C)',
      'pagination', ['pagination-end-words?a', 'pagination-end-words?b', 'pagination-end-words?j'],
      lambda r: 'P' if 'Previouspage' in text(r, 'focus') else 'C' if 'Previous, page' in text(r, 'focus')
      else 'W' if 'Previous page' in text(r, 'focus') else '-')

# Row 6
TIP = 'Deploys main to production'
table(f'tooltip: the focus window holds the tip "{TIP}" (tip) or not (-)',
      'tooltip', ['tooltip-described?before', 'tooltip-described?atfocus', 'tooltip-described?later'],
      lambda r: 'tip' if TIP in text(r, 'focus') else '-')

# Rows 18, 20
def status_cell(r):
    want = '4 results' if r['mode'] == '?different' else '3 results'
    return f"first {text(r, 'first').count('3 results')} again {text(r, 'again').count(want)}"


table('status: "3 results" in the first window; the second text in the again window (log only; see panels.txt)',
      'status', ['status-repeat', 'status-repeat?w1', 'status-repeat?w2', 'status-repeat?w3',
                 'status-repeat?different'], status_cell)

# Row 21
table('spinner: the label in the after window (log)', 'spinner',
      ['spinner-label', 'spinner-label?different'],
      lambda r: str(text(r, 'after').count('Loading builds' if r['mode'] else 'Loading runs')))

# Rows 23, 24
ERR, OK = "Error: Couldn't save Record B", 'Success: Record A saved'
table('two regions: error/success in the after window (log), in the order spoken',
      'two-regions', ['two-regions'],
      lambda r: f"{text(r, 'after').count(ERR)}/{text(r, 'after').count(OK)} "
                f"{'E>S' if 0 <= text(r, 'after').find(ERR) < text(r, 'after').find(OK) else 'S>E' if text(r, 'after').find(OK) >= 0 and text(r, 'after').find(ERR) > text(r, 'after').find(OK) else ''}")

# Row 2
FORMS = ['Alpha message one', 'Bravo message two', 'Charlie message three',
         'Delta message four', 'Echo message five']
TITLE = 'There is a problem'


def names_cell(r):
    t = text(r, 'after')
    g = 'G' if 'more item' in t else ''
    return f"{t.count(TITLE)}/" + '/'.join(str(t.count(f)) for f in FORMS) + g


table('alert names: title/form1/form2/form3/form4/form5 in the after window; G = the group phrase',
      'alert-names', ['alert-names?only=1', 'alert-names?only=2', 'alert-names?only=3',
                      'alert-names?only=4', 'alert-names?only=5', 'alert-names', 'alert-names?summary'],
      names_cell)

# Page I
MSG = 'We could not create your project. Try again.'
ERRS = ['Enter a project name', "Enter the owner's email address", 'Choose who can see the project']


def i_cell(w):
    def f(r):
        t = text(r, w)
        c = f"{t.count(TITLE)}/" + '/'.join(str(t.count(e)) for e in ERRS)
        if 'message' in r['mode']:
            c += f"/{t.count(MSG)}"
        if 'more item' in t:
            c += 'G'
        if 'Error summary' in t:
            c += 'N'
        return c
    return f


table('page I, insertion: title/m1/m2/m3[/paragraph] in the after window; G group phrase; N "Error summary" said',
      'insertion', ['i-described-named-root', 'i-described-named-root?message'], i_cell('after'))
table('page I, second submit: the first window', 'second-submit', ['i-described-named-root'], i_cell('first'))
table('page I, second submit: the second window', 'second-submit', ['i-described-named-root'], i_cell('second'))

# At load
table('at load: title/m1/m2[/paragraph] in the focus window; G group phrase; N "Error summary" said',
      'at-load', ['summary-at-load?a', 'summary-at-load?cg', 'summary-at-load?cg&describe-root',
                  'summary-at-load?cg&describe-root&message'],
      lambda r: (lambda t: f"{t.count(TITLE)}/{t.count(ERRS[0])}/{t.count(ERRS[1])}"
                 + (f"/{t.count(MSG)}" if 'message' in r['mode'] else '')
                 + ('G' if 'more item' in t else '') + ('N' if 'Error summary' in t else ''))(text(r, 'focus')))
