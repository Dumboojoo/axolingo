# Security policy

## Reporting a vulnerability

Please **don't** open a public issue for security problems.

Report them privately via GitHub instead:
[**Report a vulnerability**](https://github.com/Dumboojoo/axolingo/security/advisories/new)
(repository tab *Security* → *Report a vulnerability*).

Helpful details:

- what an attacker could do (for example: run code through a course file, or read data of other courses)
- how to reproduce it, ideally with a small example `.axo` file
- the browser and the version of Axolingo (*Settings → About Axolingo*)

You'll get an answer as soon as possible. Once a fix is released, the report is
published with credit to you, unless you prefer to stay anonymous.

## Scope

Of particular interest:

- course files that get around the import checks described in [docs/security.md](docs/security.md)
- script execution (XSS) through course content or language packs
- anything that sends learner data off the device

Courses are content made by third parties. Wrong translations or inappropriate
content in a course are not security issues: please contact the course's author.
