"""Read only the public contribution calendar. Reject partial or ambiguous results."""
from datetime import date, timedelta
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen
import json
import re
import sys

class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cells, self.counts, self.key = {}, {}, None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'td' and 'data-date' in attrs:
            self.cells[attrs['id']] = (date.fromisoformat(attrs['data-date']),int(attrs['data-level']))
        if tag == 'tool-tip':
            self.key = attrs.get('for')

    def handle_endtag(self, tag):
        if tag == 'tool-tip':
            self.key = None

    def handle_data(self, text):
        if self.key:
            match = re.match(r'(No|[\d,]+) contributions? on ', text.strip())
            if match:
                value = match[1].replace(',','')
                self.counts[self.key] = 0 if value == 'No' else int(value)

def parse(source):
    cal = Calendar()
    cal.feed(source)
    ordered = sorted((day,cal.counts[key],level) for key,(day,level) in cal.cells.items())
    if not 365 <= len(ordered) <= 372:
        raise ValueError('Calendar length changed')
    active = best = run = total = 0
    days = []
    for i,(day,n,level) in enumerate(ordered):
        if day != ordered[0][0]+timedelta(days=i) or level not in range(5) or bool(n)!=bool(level):
            raise ValueError('Unexpected calendar cell')
        active += n>0
        total += n
        run = run+1 if n else 0
        best = max(best,run)
        days.append([day.isoformat(),n,level])
    expected = re.search(r'([\d,]+)\s+contributions?\s+in the last year',source)
    if not expected or int(expected[1].replace(',','')) != total:
        raise ValueError('Public totals disagree')
    return dict(total=total,active=active,best=best,days=days)

if __name__ == '__main__':
    if len(sys.argv)>1:
        source = Path(sys.argv[1]).read_text(encoding='utf8')
    else:
        req = Request('https://github.com/users/haluu07/contributions',headers={'Accept-Language':'en-US','User-Agent':'haluu07-public-portfolio'})
        with urlopen(req,timeout=25) as response:
            source = response.read().decode()
    data = parse(source)
    print(data['days'][0][0],data['days'][-1][0],data['total'],data['active'],data['best'])
    Path('live').mkdir(exist_ok=True)
    Path('live/activity.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
