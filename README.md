# Till

**Till your finances.** Steady, healthy growth — one deliberate month at a time.

Nobody taught us this in school. Till is a small set of tools for figuring out where your money actually stands and where it's headed, without the jargon, the guilt, or the spreadsheet-shaped anxiety. You put in your numbers, it shows you the picture, you stay in control without the big setup. Best of all, it's free.

This isn't financial advice, this is just a suite of tools I built for myself. It's what's worked for me.

## Key Features

- **Net Worth Calculator** — track assets across sinking funds, investments, tax-advantaged accounts, personal property, and home equity, alongside what you owe.
- **Debt Payoff Tool** — amortize up to three debts at once and compare payoff timelines and total interest.
- **Coast FIRE Calculator** — see your coast number across different retirement ages, and when you can stop actively contributing.
- **Budget Tracker** — allocate income across categories against targets you set, with real-time status.
- **Monthly Buckets** — plan out paycheck allocations ahead of time.

All the math runs in your browser. Your numbers stay on your device.

## Getting started

You'll need [Docker](https://www.docker.com/) running locally.

```bash
./finboard.sh start
```

This brings everything up. Open [http://localhost:3000](http://localhost:3000) and start tilling.

```bash
./finboard.sh status   # check what's running
./finboard.sh stop      # shut it all down
```

## Design principles

- **Clarity over cleverness.** If a number needs a footnote to explain it, it's the wrong number to show.
- **Control, not compliance.** No accounts to link, no spending judged for you — you decide what goes in and what it means.
- **Built for people starting from zero.** No assumed background in finance. The tools meet you where you are.
