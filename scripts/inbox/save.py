#!/usr/bin/env python3
"""Saves what visitors searched for, asked and sent as notes on our own computer (a Mac).

    save.py key             makes the key, keeps it in the keychain and prints its SHA-256
    save.py run FOLDER      writes the notes into FOLDER
    save.py install FOLDER  does that now, at every sign-in and every six hours

Put the printed SHA-256 into keeper/lib/inbox.ts. Use a folder outside Git that nobody shares. Every
run writes the notes again from scratch, so whatever our store deleted also leaves the copy.
What visitors wrote is data. It must never run or load anything, so its marks are escaped.
"""
import hashlib
import json
import os
import plistlib
import re
import secrets
import subprocess
import sys
from datetime import datetime
from pathlib import Path

ADDRESS = os.environ.get('INBOX_ADDRESS', 'https://observatory-keeper.vercel.app/api/inbox')
NAME = 'md.observatory.inbox'
LOG = Path.home() / 'Library/Logs/observatory-inbox.log'
MARK = '<!-- Written by scripts/inbox/save.py. Changes here are lost. -->'
NEXT = {'asked': 'then asked again', 'feedback': 'then opened the feedback form', 'closed': 'then closed it'}


def keychain(*words, **options):
    return subprocess.run(['/usr/bin/security', *words], capture_output=True, text=True, **options)


def read_key():
    if os.environ.get('INBOX_KEY'):  # for tests
        return os.environ['INBOX_KEY']
    found = keychain('find-generic-password', '-s', NAME, '-w')
    return found.stdout.strip() if found.returncode == 0 else ''


def make_key():
    key = read_key()
    if not key:
        key = secrets.token_hex(32)
        # Through standard input, because other programs can see a command's words
        keychain('-i', input=f'add-generic-password -a observatory -s {NAME} -w {key}\n')
        if read_key() != key:
            sys.exit('The keychain did not keep the key')
    print(hashlib.sha256(key.encode()).hexdigest())


def fetch():
    key = read_key()
    if not key:
        sys.exit('There is no key yet')
    done = subprocess.run(
        ['/usr/bin/curl', '--silent', '--show-error', '--fail', '--max-time', '60', '--config', '-', ADDRESS],
        input=f'header = "Authorization: Bearer {key}"\n', capture_output=True, text=True)
    if done.returncode:
        sys.exit(f'Could not fetch: {done.stderr.strip()}')
    answer = json.loads(done.stdout)
    return answer['searches'], answer['messages']


def plain(text):
    """The same words, without anything a notes app would turn into code, a link, a tag or a picture"""
    text = re.sub(r'([\\`*_{}\[\]<>()#!|~=$%^:&+-])', r'\\\1', str(text))
    return re.sub(r'\s*[\r\n\u2028\u2029]+\s*', ' / ', text).strip()


def day(date):
    return f'{datetime.strptime(date, "%Y-%m-%d"):%A, %B} {int(date[8:])}, {date[:4]}'


def by_day(entries, show):
    lines, last = [], None
    for entry in sorted(entries, key=lambda entry: entry['date'], reverse=True):
        if entry['date'] != last:
            last = entry['date']
            lines += ['', f'## {day(last)}', '']
        lines += show(entry)
    return lines


def show_search(search):
    return [f"- {plain(search['query'])}{'' if search['found'] else ' **(found nothing)**'}"]


def show_question(search):
    answer = search['answer']
    pressed = answer.get('pressed') or []
    links = ', '.join(plain(link) + (' **(pressed)**' if link in pressed else '') for link in answer.get('links') or [])
    after = NEXT.get(answer.get('next'))
    lines = [f"- **{plain(search['query'])}**", f"    - {plain(answer.get('text') or '') or '**No answer**'}"]
    if links:
        lines.append(f'    - Links: {links}')
    if after:
        lines.append(f'    - The visitor {after}')
    return lines


def show_message(message):
    return [f"- From {'an agent' if message['from'] == 'agent' else 'a person'}: {plain(message['message'])}"]


def notes(searches, messages):
    questions = [search for search in searches if search.get('answer')]
    others = [search for search in searches if not search.get('answer')]
    return {
        'Searches.md': ('What people searched for', by_day(others, show_search)),
        'Questions to our agent.md': ('What people asked our agent, and its answers', by_day(questions, show_question)),
        'Messages.md': ('What people and agents sent us', by_day(messages, show_message)),
    }


def run(folder):
    folder = Path(folder).expanduser().resolve()
    if any((parent / '.git').exists() for parent in [folder, *folder.parents]):
        sys.exit('That folder is in a Git repository')
    written = notes(*fetch())
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    now = datetime.now()
    for name, (title, lines) in written.items():
        place = folder / name
        if place.exists() and MARK not in place.read_text(encoding='utf-8'):
            sys.exit(f'{name} is not one of ours, so it stays as it is')
        head = [MARK, f'# {title}', '', f'Updated {now:%Y-%m-%d %H:%M}. Our own tests are in here too.']
        new = folder / f'.{name}.new'
        new.write_text('\n'.join([*head, *(lines or ['', 'Nothing yet.'])]) + '\n', encoding='utf-8')
        new.chmod(0o600)
        new.replace(place)
    print(f'{now:%Y-%m-%d %H:%M} saved')


def install(folder):
    run(folder)
    agent = Path.home() / f'Library/LaunchAgents/{NAME}.plist'
    agent.parent.mkdir(parents=True, exist_ok=True)
    agent.write_bytes(plistlib.dumps({
        'Label': NAME,
        'ProgramArguments': [sys.executable, str(Path(__file__).resolve()), 'run', str(Path(folder).expanduser().resolve())],
        'RunAtLoad': True,
        'StartInterval': 6 * 60 * 60,
        'StandardOutPath': str(LOG),
        'StandardErrorPath': str(LOG),
    }))
    me = f'gui/{os.getuid()}'
    subprocess.run(['/bin/launchctl', 'bootout', f'{me}/{NAME}'], capture_output=True)
    subprocess.run(['/bin/launchctl', 'bootstrap', me, str(agent)], check=True)


if __name__ == '__main__':
    os.umask(0o077)
    if sys.argv[1:] == ['key']:
        make_key()
    elif len(sys.argv) == 3 and sys.argv[1] in ('run', 'install'):
        {'run': run, 'install': install}[sys.argv[1]](sys.argv[2])
    else:
        sys.exit(__doc__)
